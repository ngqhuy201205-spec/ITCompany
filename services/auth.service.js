const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/user.model');
const mfaService = require('./mfa.service');
const { OAuth2Client } = require('google-auth-library');
const { sendOTP, sendWelcomeEmail } = require('./email.service');
const { generateOTPForPurpose, verifyOTP, getOTPStatus } = require('./otp.service');
const logger = require('../utils/logger');

// Stores nonces for TempTokens to ensure single-use
const usedNonces = new Set();

// Clean up nonces periodically (every hour)
setInterval(() => {
  usedNonces.clear();
}, 60 * 60 * 1000);

class AuthService {
  // Generate tokens
  generateTokens(userId, email, role) {
    const accessToken = jwt.sign(
      { id: userId, email, role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    const refreshToken = jwt.sign(
      { id: userId, type: 'refresh' },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );
    
    return {
      accessToken,
      refreshToken,
      expiresIn: process.env.JWT_EXPIRES_IN || '15m'
    };
  }

  // Generate temporary token for 2FA/email verification
  generateTempToken(userId, email, role, purpose = 'login') {
    const nonce = crypto.randomBytes(16).toString('hex');
    return jwt.sign(
      { id: userId, email, role, purpose, nonce, type: 'temp' },
      process.env.JWT_SECRET,
      { expiresIn: '5m' } // 5 minutes for OTP verification
    );
  }

  // Enhanced user registration with OTP verification
  async register(data) {
    try {
      const { name, email, password, department, phone, position, bio } = data;
      
      // Check if user already exists
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        throw new Error('Email đã được sử dụng');
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);
      
      // Create user with email verification required
      const user = await User.create({
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        department,
        phone,
        position,
        bio,
        emailVerified: false,
        isActive: true,
        role: 'employee'
      });

      // Generate and send OTP for email verification
      const otpResult = await generateOTPForPurpose(email, user, 'register');
      if (otpResult.success) {
        await sendOTP(email, otpResult.otp, 'register');
      }

      // Send welcome email (but don't wait for it)
      sendWelcomeEmail(email, name).catch(err => {
        console.error('Failed to send welcome email:', err);
      });

      return {
        success: true,
        message: 'Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          emailVerified: false
        }
      };
    } catch (error) {
      console.error('Registration error:', error);
      throw new Error(error.message || 'Đăng ký thất bại');
    }
  }

  // Enhanced login with 2-step verification
  async login(data, ip = 'unknown') {
    try {
      const { email, password } = data;
      
      // Find user
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        logger.security.warn('LOGIN_FAILED', 'Thử đăng nhập thất bại: người dùng không tồn tại.', { email, ip });
        throw new Error('Email hoặc mật khẩu không đúng');
      }

      // Check account status
      if (!user.isActive) {
        logger.security.alert('ACCOUNT_LOCKED', 'Đăng nhập vào tài khoản đã bị vô hiệu hóa', { userId: user._id, email, ip });
        throw new Error('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên');
      }

      if (user.lockUntil && user.lockUntil > Date.now()) {
        const unlockTime = new Date(user.lockUntil).toLocaleString('vi-VN');
        throw new Error(`Tài khoản tạm khóa đến ${unlockTime}`);
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        // Increment login attempts
        await user.incrementLoginAttempts();
        logger.security.warn('LOGIN_FAILED', `Thử đăng nhập sai mật khẩu (Lần ${user.loginAttempts})`, { userId: user._id, email, ip });
        
        if (user.lockUntil && user.lockUntil > Date.now()) {
          logger.security.alert('ACCOUNT_LOCKED', 'Tài khoản bị khóa tự động do quá nhiều lần thử sai', { userId: user._id, email, ip });
        }
        
        throw new Error('Email hoặc mật khẩu không đúng');
      }

      // Reset login attempts on successful password verification
      await user.resetLoginAttempts();
      
      // Track IP
      if (!user.knownIps.includes(ip)) {
        logger.security.info('NEW_DEVICE_LOGIN', 'Người dùng đăng nhập từ địa chỉ IP mới', { userId: user._id, email, ip });
        user.knownIps.push(ip);
      }
      user.lastLoginIp = ip;

      // Check if 2FA is enabled
      if (user.twoFactorEnabled) {
        // Generate OTP for 2FA verification
        const otpResult = await generateOTPForPurpose(email, user, 'login');
        if (otpResult.success) {
          await sendOTP(email, otpResult.otp, 'login');
        }

        return {
          success: true,
          requiresTwoFactor: true,
          message: 'Vui lòng nhập mã OTP đã được gửi đến email của bạn',
          tempToken: this.generateTempToken(user._id, email, user.role, 'login')
        };
      }

      // If 2FA is not enabled, check if email is verified
      if (!user.emailVerified) {
        // Generate OTP for email verification
        const otpResult = await generateOTPForPurpose(email, user, 'register');
        if (otpResult.success) {
          await sendOTP(email, otpResult.otp, 'register');
        }

        return {
          success: true,
          requiresEmailVerification: true,
          message: 'Vui lòng xác thực email trước khi đăng nhập',
          tempToken: this.generateTempToken(user._id, email, user.role, 'register')
        };
      }

      // Direct login successful (no 2FA, email verified)
      const tokens = this.generateTokens(user._id, user.email, user.role);
      
      // Update last login
      user.lastLogin = new Date();
      await user.save();

      return {
        success: true,
        message: 'Đăng nhập thành công',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department,
          twoFactorEnabled: user.twoFactorEnabled,
          emailVerified: user.emailVerified
        },
        tokens
      };
    } catch (error) {
      console.error('Login error:', error);
      throw new Error(error.message || 'Đăng nhập thất bại');
    }
  }

  // Google OAuth Login
  async googleLogin(credential, ip = 'unknown') {
    try {
      const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      const { email, name, picture, sub: googleId } = payload;
      
      let user = await User.findOne({ email: email.toLowerCase() });
      
      if (user) {
        // Link google account to existing user if not linked
        if (!user.googleId) {
          user.googleId = googleId;
          user.authProvider = 'google';
        }
      } else {
        // Create new user using Google Auth
        // Generate random secure password since it's required (but unused for google provider)
        const randomPassword = crypto.randomBytes(16).toString('hex');
        
        user = new User({
          name: name,
          email: email.toLowerCase(),
          password: randomPassword,
          authProvider: 'google',
          googleId: googleId,
          role: 'employee',
          department: 'General', // Default department
          avatar: picture,
          emailVerified: true // Auto verified by Google
        });
      }
      
      if (!user.isActive) {
        logger.security.alert('ACCOUNT_LOCKED', 'Cố gắng Đăng nhập bằng Google vào tài khoản đã bị khóa', { userId: user._id, email, ip });
        throw new Error('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên');
      }
      
      // Track IP
      if (!user.knownIps.includes(ip)) {
        logger.security.info('NEW_DEVICE_LOGIN', 'Đăng nhập Google từ thiết bị mới', { userId: user._id, email, ip });
        user.knownIps.push(ip);
      }
      user.lastLoginIp = ip;
      // Tránh cập nhật lastLogin cho tới khi mã OTP được xác thực
      await user.save();

      // Bắt buộc quá trình Generate OTP verification cho Google Login
      const otpResult = await generateOTPForPurpose(user.email, user, 'google_login');
      if (otpResult.success) {
        await sendOTP(user.email, otpResult.otp, 'login');
      }

      return {
        success: true,
        requiresTwoFactor: true,
        message: 'Vui lòng nhập mã OTP đã được gửi đến email của bạn để tiếp tục',
        email: user.email,
        tempToken: this.generateTempToken(user._id, user.email, user.role, 'google_login')
      };
    } catch (error) {
      console.error('Google Login error:', error);
      throw new Error(error.message || 'Xác thực Google thất bại');
    }
  }

  // Verify 2FA or email verification OTP
  async verifyOTP(data, ip = 'unknown') {
    try {
      const { tempToken, email, password, twoFactorToken = null, backupCode = null } = data;
      
      // Verify temp token
      const decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
      
      // Prevent token reuse (Single-use temp token)
      if (usedNonces.has(decoded.nonce)) {
        logger.security.alert('TOKEN_REUSE', 'Phát hiện token OTP bị sử dụng lại', { email, ip, nonce: decoded.nonce });
        throw new Error('Token này đã được sử dụng. Vui lòng đăng nhập lại.');
      }
      
      const user = await User.findById(decoded.id);
      
      if (!user) {
        throw new Error('Token không hợp lệ');
      }

      // Re-verify password for security (SKIP if this is a Google Login since they don't have passwords)
      if (decoded.purpose !== 'google_login') {
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
          throw new Error('Mật khẩu không đúng');
        }
      }

      // Determine verification purpose
      const purpose = decoded.purpose === 'google_login' ? 'google_login' : (user.twoFactorEnabled ? 'login' : 'register');
      
      // Verify OTP
      const otpVerification = await verifyOTP(email, twoFactorToken || backupCode, purpose);
      
      if (!otpVerification.success) {
        // Log OTP mismatch
        logger.security.warn('OTP_FAILED', `Nhập sai OTP (${purpose}).`, { userId: user._id, email, ip });
        // After failed OTP verify, increment user login attempts to protect against brute forcing OTP endpoints
        await user.incrementLoginAttempts();
        throw new Error(otpVerification.message);
      }

      // Mark the nonce as used so token cannot be replayed
      usedNonces.add(decoded.nonce);
      user.lastLoginIp = ip;

      // If email verification, mark email as verified
      if (!user.emailVerified && purpose === 'register') {
        user.emailVerified = true;
        user.emailVerificationToken = null;
        await user.save();
        
        return {
          success: true,
          message: 'Email đã được xác thực thành công',
          emailVerified: true
        };
      }

      // If 2FA verification, generate tokens
      if ((user.twoFactorEnabled && purpose === 'login') || purpose === 'google_login') {
        const tokens = this.generateTokens(user._id, user.email, user.role);
        
        // Update last login
        user.lastLogin = new Date();
        await user.save();

        return {
          success: true,
          message: 'Xác thực 2FA thành công',
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            twoFactorEnabled: user.twoFactorEnabled,
            emailVerified: user.emailVerified
          },
          tokens
        };
      }

      throw new Error('Quá trình xác thực không hợp lệ');
    } catch (error) {
      console.error('OTP verification error:', error);
      throw new Error(error.message || 'Xác thực OTP thất bại');
    }
  }

  // Refresh token
  async refreshToken(refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET);
      
      if (decoded.type !== 'refresh') {
        throw new Error('Invalid refresh token');
      }

      const user = await User.findById(decoded.id);
      if (!  user || !user.isActive) {
        throw new Error('User not found or inactive');
      }

      const tokens = this.generateTokens(user._id, user.email, user.role);
      
      return {
        success: true,
        message: 'Token refreshed successfully',
        tokens
      };
    } catch (error) {
      console.error('Token refresh error:', error);
      throw new Error('Invalid refresh token');
    }
  }

  // Logout
  async logout(userId) {
    try {
      // In a real implementation, you might want to:
      // 1. Add token to blacklist
      // 2. Update user status to offline
      // 3. Clear any active sessions
      
      const user = await User.findById(userId);
      if (user) {
        user.status = 'offline';
        await user.save();
      }

      return {
        success: true,
        message: 'Đăng xuất thành công'
      };
    } catch (error) {
      console.error('Logout error:', error);
      throw new Error('Đăng xuất thất bại');
    }
  }

  // Forgot password
  async forgotPassword(email) {
    try {
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        // Don't reveal if email exists or not for security
        return {
          success: true,
          message: 'Nếu email tồn tại, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu'
        };
      }

      // Generate password reset token
      const resetToken = jwt.sign(
        { id: user._id, email: user.email, type: 'password_reset' },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      // Generate and send OTP
      const otpResult = await generateOTPForPurpose(email, user, 'password_reset');
      if (otpResult.success) {
        const { sendPasswordResetEmail } = require('./email.service');
        await sendPasswordResetEmail(email, resetToken);
      }

      // Save reset token to user
      user.passwordResetToken = resetToken;
      user.passwordResetExpires = Date.now() + 60 * 60 * 1000; // 1 hour
      await user.save();

      return {
        success: true,
        message: 'Hướng dẫn đặt lại mật khẩu đã được gửi đến email của bạn'
      };
    } catch (error) {
      console.error('Forgot password error:', error);
      throw new Error(error.message || 'Gửi email đặt lại mật khẩu thất bại');
    }
  }

  // Reset password
  async resetPassword(token, newPassword) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      if (decoded.type !== 'password_reset') {
        throw new Error('Token đặt lại mật khẩu không hợp lệ');
      }

      const user = await User.findById(decoded.id);
      if (!user) {
        throw new Error('Token không hợp lệ');
      }

      if (user.passwordResetExpires < Date.now()) {
        throw new Error('Token đã hết hạn');
      }

      if (user.passwordResetToken !== token) {
        throw new Error('Token không hợp lệ');
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 12);

      // Update password
      user.password = hashedPassword;
      user.passwordResetToken = null;
      user.passwordResetExpires = null;
      user.lastPasswordReset = new Date();
      await user.save();

      return {
        success: true,
        message: 'Mật khẩu đã được đặt lại thành công'
      };
    } catch (error) {
      console.error('Reset password error:', error);
      throw new Error(error.message || 'Đặt lại mật khẩu thất bại');
    }
  }

  // Change password
  async changePassword(userId, currentPassword, newPassword) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        throw new Error('Mật khẩu hiện tại không đúng');
      }

      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 12);

      // Update password
      user.password = hashedNewPassword;
      user.lastPasswordChange = new Date();
      await user.save();

      return {
        success: true,
        message: 'Mật khẩu đã được thay đổi thành công'
      };
    } catch (error) {
      console.error('Change password error:', error);
      throw new Error(error.message || 'Thay đổi mật khẩu thất bại');
    }
  }

  // Resend OTP
  async resendOTP(email, purpose = 'login') {
    try {
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        throw new Error('Email không tồn tại');
      }

      // Check OTP status
      const otpStatus = await getOTPStatus(email, purpose);
      if (otpStatus.exists && !otpStatus.isExpired && otpStatus.timeRemaining > 60000) {
        throw new Error('OTP hiện tại vẫn còn hiệu lực. Vui lòng kiểm tra email.');
      }

      // Generate new OTP
      const otpResult = await generateOTPForPurpose(email, user, purpose);
      if (otpResult.success) {
        await sendOTP(email, otpResult.otp, purpose);
      }

      return {
        success: true,
        message: 'OTP mới đã được gửi đến email của bạn',
        expiresAt: otpResult.expiresAt
      };
    } catch (error) {
      console.error('Resend OTP error:', error);
      throw new Error(error.message || 'Gửi lại OTP thất bại');
    }
  }

  // Verify email
  async verifyEmail(token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      
      if (!user) {
        throw new Error('Token không hợp lệ');
      }

      if (user.emailVerified) {
        throw new Error('Email đã được xác thực trước đó');
      }

      user.emailVerified = true;
      user.emailVerificationToken = null;
      await user.save();

      return {
        success: true,
        message: 'Email đã được xác thực thành công',
        emailVerified: true
      };
    } catch (error) {
      console.error('Email verification error:', error);
      throw new Error(error.message || 'Xác thực email thất bại');
    }
  }
}

module.exports = new AuthService();
