const { generateOTP } = require('./email.service');
const bcrypt = require('bcryptjs');
const User = require('../models/user.model');

// In-memory OTP storage for development (in production, use Redis or database)
const otpStore = new Map();

// OTP expiration time (5 minutes)
const OTP_EXPIRY_TIME = 5 * 60 * 1000; // 5 minutes in milliseconds
const OTP_COOLDOWN_TIME = 30 * 1000; // 30 seconds cooldown between requests

// Rate limiting for OTP requests
const otpRateLimit = new Map();

const canRequestOTP = (email) => {
  const now = Date.now();
  const LIMIT_WINDOW = 10 * 60 * 1000; // 10 minutes
  const MAX_REQUESTS = 5;
  const userRate = otpRateLimit.get(email) || { count: 0, timestamp: now };

  if (now - userRate.timestamp > LIMIT_WINDOW) {
    userRate.count = 1;
    userRate.timestamp = now;
  } else {
    if (userRate.count >= MAX_REQUESTS) {
      const waitTime = Math.ceil((LIMIT_WINDOW - (now - userRate.timestamp)) / 60000);
      return {
        allowed: false,
        message: `Quá nhiều yêu cầu. Vui lòng thử lại sau ${waitTime} phút.`
      };
    }
    
    // Also enforce 30 seconds cooldown between consecutive requests
    if (now - userRate.timestamp < OTP_COOLDOWN_TIME && userRate.count > 0) {
      return {
        allowed: false,
        message: 'Vui lòng đợi 30 giây trước khi yêu cầu OTP mới.'
      };
    }
    
    userRate.count += 1;
    userRate.timestamp = now;
  }
  
  otpRateLimit.set(email, userRate);
  return { allowed: true };
};

// Generate and store OTP for user
const generateAndStoreOTP = async (email, purpose = 'login') => {
  try {
    const normalizedEmail = email.toLowerCase();
    // Check rate limiting
    const rateCheck = canRequestOTP(normalizedEmail);
    if (!rateCheck.allowed) {
      throw new Error(rateCheck.message);
    }

    // Generate new OTP
    const otp = generateOTP();
    const hashedOTP = await bcrypt.hash(otp, 10);
    const expiresAt = Date.now() + OTP_EXPIRY_TIME;
    
    // Store OTP with metadata
    const otpData = {
      email: normalizedEmail,
      hashedOTP,
      purpose, // 'login', 'register', 'password_reset', '2fa_setup'
      attempts: 0,
      maxAttempts: 3,
      createdAt: Date.now(),
      expiresAt
    };
    
    // Clean up expired OTPs for this email first
    cleanupExpiredOTPs(normalizedEmail);
    
    // Store new OTP
    const key = `${normalizedEmail}_${purpose}`;
    otpStore.set(key, otpData);
    
    console.log(`OTP generated for ${email} (${purpose}):`, {
      purpose,
      expiresAt: new Date(expiresAt).toISOString()
    });
    
    return {
      success: true,
      otp, // Return plain OTP for sending via email
      expiresAt,
      message: 'OTP đã được tạo thành công'
    };
    
  } catch (error) {
    console.error('Error generating OTP:', error);
    throw error;
  }
};

// Verify OTP
const verifyOTP = async (email, otp, purpose = 'login') => {
  try {
    const key = `${email.toLowerCase()}_${purpose}`;
    const storedData = otpStore.get(key);
    
    if (!storedData) {
      return {
        success: false,
        message: 'OTP không tồn tại hoặc đã hết hạn',
        code: 'OTP_NOT_FOUND'
      };
    }
    
    // Check if OTP is expired
    if (Date.now() > storedData.expiresAt) {
      otpStore.delete(key);
      return {
        success: false,
        message: 'OTP đã hết hạn',
        code: 'OTP_EXPIRED'
      };
    }
    
    // Check maximum attempts
    if (storedData.attempts >= storedData.maxAttempts) {
      otpStore.delete(key);
      return {
        success: false,
        message: 'Đã đạt số lần thử tối đa. Vui lòng yêu cầu OTP mới',
        code: 'OTP_MAX_ATTEMPTS'
      };
    }
    
    // Increment attempt count
    storedData.attempts++;
    otpStore.set(key, storedData);
    
    // Verify OTP securely using bcrypt
    const isValid = await bcrypt.compare(otp, storedData.hashedOTP);
    
    if (isValid) {
      // OTP is valid, remove from store
      otpStore.delete(key);
      
      console.log(`OTP verified successfully for ${email} (${purpose})`);
      
      return {
        success: true,
        message: 'OTP hợp lệ',
        verifiedAt: Date.now()
      };
    } else {
      // Invalid OTP
      const remainingAttempts = storedData.maxAttempts - storedData.attempts;
      
      return {
        success: false,
        message: `OTP không hợp lệ. Còn ${remainingAttempts} lần thử`,
        code: 'OTP_INVALID',
        remainingAttempts
      };
    }
    
  } catch (error) {
    console.error('Error verifying OTP:', error);
    throw error;
  }
};

// Clean up expired OTPs
const cleanupExpiredOTPs = (email = null) => {
  const now = Date.now();
  const keysToDelete = [];
  
  for (const [key, data] of otpStore.entries()) {
    if (now > data.expiresAt) {
      if (!email || key.startsWith(email.toLowerCase())) {
        keysToDelete.push(key);
      }
    }
  }
  
  keysToDelete.forEach(key => {
    otpStore.delete(key);
  });
  
  if (keysToDelete.length > 0) {
    console.log(`Cleaned up ${keysToDelete.length} expired OTPs`);
  }
};

// Get OTP status
const getOTPStatus = async (email, purpose = 'login') => {
  try {
    const key = `${email.toLowerCase()}_${purpose}`;
    const storedData = otpStore.get(key);
    
    if (!storedData) {
      return {
        exists: false,
        message: 'Không có OTP nào đang chờ xác thực'
      };
    }
    
    const now = Date.now();
    const isExpired = now > storedData.expiresAt;
    const timeRemaining = Math.max(0, storedData.expiresAt - now);
    
    return {
      exists: true,
      isExpired,
      timeRemaining,
      attempts: storedData.attempts,
      maxAttempts: storedData.maxAttempts,
      createdAt: storedData.createdAt,
      expiresAt: storedData.expiresAt
    };
    
  } catch (error) {
    console.error('Error getting OTP status:', error);
    throw error;
  }
};

// Revoke OTP
const revokeOTP = async (email, purpose = 'login') => {
  try {
    const key = `${email.toLowerCase()}_${purpose}`;
    const existed = otpStore.has(key);
    otpStore.delete(key);
    
    console.log(`OTP revoked for ${email} (${purpose})`);
    
    return {
      success: true,
      message: existed ? 'OTP đã được thu hồi' : 'Không có OTP để thu hồi'
    };
    
  } catch (error) {
    console.error('Error revoking OTP:', error);
    throw error;
  }
};

// Get all OTPs for monitoring (admin only)
const getAllOTPs = () => {
  const otps = [];
  const now = Date.now();
  
  for (const [key, data] of otpStore.entries()) {
    otps.push({
      key,
      email: data.email,
      purpose: data.purpose,
      attempts: data.attempts,
      maxAttempts: data.maxAttempts,
      createdAt: data.createdAt,
      expiresAt: data.expiresAt,
      isExpired: now > data.expiresAt,
      timeRemaining: Math.max(0, data.expiresAt - now)
    });
  }
  
  return otps;
};

// Clean up rate limiting entries older than 1 hour
const cleanupRateLimit = () => {
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;
  
  for (const [email, userRate] of otpRateLimit.entries()) {
    if (now - userRate.timestamp > oneHour) {
      otpRateLimit.delete(email);
    }
  }
};

// Schedule cleanup tasks
setInterval(() => {
  cleanupExpiredOTPs();
  cleanupRateLimit();
}, 5 * 60 * 1000); // Run every 5 minutes

// Enhanced OTP generation for different purposes
const generateOTPForPurpose = async (email, user = null, purpose = 'login') => {
  try {
    // Additional validation based on purpose
    switch (purpose) {
      case 'login':
        // Check if user exists and is active
        if (user) {
          if (!user.isActive) {
            throw new Error('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên');
          }
          if (user.lockUntil && user.lockUntil > Date.now()) {
            const unlockTime = new Date(user.lockUntil).toLocaleString('vi-VN');
            throw new Error(`Tài khoản tạm khóa đến ${unlockTime}`);
          }
        }
        break;
        
      case 'register':
        // Check if email already exists
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
          throw new Error('Email đã được sử dụng. Vui lòng sử dụng email khác');
        }
        break;
        
      case 'password_reset':
        // Check if user exists
        if (!user) {
          throw new Error('Email không tồn tại trong hệ thống');
        }
        break;
        
      case '2fa_setup':
        // User must be logged in for 2FA setup
        if (!user) {
          throw new Error('Bạn cần đăng nhập để thiết lập 2FA');
        }
        break;
    }
    
    return await generateAndStoreOTP(email, purpose);
    
  } catch (error) {
    console.error(`Error generating OTP for ${purpose}:`, error);
    throw error;
  }
};

module.exports = {
  generateAndStoreOTP,
  generateOTPForPurpose,
  verifyOTP,
  getOTPStatus,
  revokeOTP,
  getAllOTPs,
  cleanupExpiredOTPs,
  canRequestOTP,
  OTP_EXPIRY_TIME,
  OTP_COOLDOWN_TIME
};
