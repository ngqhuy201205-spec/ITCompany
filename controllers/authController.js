const jwt = require('jsonwebtoken');
const authService = require('../services/auth.service');
const mfaService = require('../services/mfa.service');
const { generateOTPForPurpose, verifyOTP, getOTPStatus } = require('../services/otp.service');
const User = require('../models/user.model');

// Helper for Pro Level Security: Set HttpOnly Cookies
const setAuthCookies = (res, tokens) => {
  const isProd = process.env.NODE_ENV === 'production';
  if (!tokens) return;
  if (tokens.accessToken) {
    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000 // 15 minutes
    });
  }
  if (tokens.refreshToken) {
    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
  }
};

class AuthController {
  // Register user
  async register(req, res) {
    try {
      const result = await authService.register(req.body);
      res.status(201).json({
        success: true,
        message: result.message,
        user: result.user
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'REGISTRATION_FAILED'
      });
    }
  }

  // Login user
  async login(req, res) {
    try {
      const result = await authService.login(req.body, req.ip);
      
      if (result.requiresTwoFactor || result.requiresEmailVerification) {
        // Return temp token for 2FA/email verification
        res.status(200).json({
          success: true,
          message: result.message,
          requiresTwoFactor: result.requiresTwoFactor || false,
          requiresEmailVerification: result.requiresEmailVerification || false,
          tempToken: result.tempToken
        });
      } else {
        // Direct login success
        setAuthCookies(res, result.tokens);
        res.status(200).json({
          success: true,
          message: result.message,
          user: result.user,
          tokens: result.tokens
        });
      }
    } catch (error) {
      res.status(401).json({
        success: false,
        message: error.message,
        code: 'LOGIN_FAILED'
      });
    }
  }

  // Google Login
  async googleLogin(req, res) {
    try {
      const { credential } = req.body;
      if (!credential) {
        return res.status(400).json({
          success: false,
          message: 'Credential token is required',
          code: 'MISSING_CREDENTIAL'
        });
      }

      const result = await authService.googleLogin(credential, req.ip);
      
      if (result.requiresTwoFactor) {
        res.status(200).json({
          success: true,
          message: result.message,
          requiresTwoFactor: true,
          tempToken: result.tempToken,
          email: result.email
        });
      } else {
        setAuthCookies(res, result.tokens);
        res.status(200).json({
          success: true,
          message: result.message,
          user: result.user,
          tokens: result.tokens
        });
      }
    } catch (error) {
      res.status(401).json({
        success: false,
        message: error.message,
        code: 'GOOGLE_LOGIN_FAILED'
      });
    }
  }

  // Verify OTP (for both 2FA and email verification)
  async verifyOTP(req, res) {
    try {
      const { tempToken, email, password, twoFactorToken, backupCode } = req.body;
      const result = await authService.verifyOTP({ tempToken, email, password, twoFactorToken, backupCode }, req.ip);
      
      if (result.emailVerified) {
        // Email verification successful
        res.status(200).json({
          success: true,
          message: result.message,
          emailVerified: true
        });
      } else if (result.user && result.tokens) {
        // 2FA verification successful, complete login
        setAuthCookies(res, result.tokens);
        res.status(200).json({
          success: true,
          message: result.message,
          user: result.user,
          tokens: result.tokens
        });
      } else {
        res.status(400).json({
          success: false,
          message: result.message,
          code: 'OTP_VERIFICATION_FAILED'
        });
      }
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'OTP_VERIFICATION_ERROR'
      });
    }
  }

  // Send OTP
  async sendOTP(req, res) {
    try {
      const { email, purpose } = req.body;
      const result = await authService.resendOTP(email, purpose);
      
      res.status(200).json({
        success: true,
        message: result.message,
        expiresAt: result.expiresAt
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'SEND_OTP_FAILED'
      });
    }
  }

  // Refresh token
  async refreshToken(req, res) {
    try {
      const { refreshToken } = req.body;
      const result = await authService.refreshToken(refreshToken);
      
      res.status(200).json({
        success: true,
        message: result.message,
        tokens: result.tokens
      });
    } catch (error) {
      res.status(401).json({
        success: false,
        message: error.message,
        code: 'TOKEN_REFRESH_FAILED'
      });
    }
  }

  // Logout
  async logout(req, res) {
    try {
      const result = await authService.logout(req.user.id);
      
      // Clear cookies
      res.clearCookie('accessToken');
      res.clearCookie('refreshToken');
      
      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
        code: 'LOGOUT_FAILED'
      });
    }
  }

  // Forgot password
  async forgotPassword(req, res) {
    try {
      const { email } = req.body;
      const result = await authService.forgotPassword(email);
      
      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'FORGOT_PASSWORD_FAILED'
      });
    }
  }

  // Reset password
  async resetPassword(req, res) {
    try {
      const { token, newPassword } = req.body;
      const result = await authService.resetPassword(token, newPassword);
      
      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'RESET_PASSWORD_FAILED'
      });
    }
  }

  // Verify email
  async verifyEmail(req, res) {
    try {
      const { token } = req.body;
      const result = await authService.verifyEmail(token);
      
      res.status(200).json({
        success: true,
        message: result.message,
        emailVerified: result.emailVerified
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'EMAIL_VERIFICATION_FAILED'
      });
    }
  }

  // Change password
  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;
      const result = await authService.changePassword(req.user.id, currentPassword, newPassword);
      
      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'CHANGE_PASSWORD_FAILED'
      });
    }
  }

  // Get user profile
  async getProfile(req, res) {
    try {
      const user = await User.findById(req.user.id).select('-password -twoFactorSecret -backupCodes');
      
      res.status(200).json({
        success: true,
        user
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
        code: 'PROFILE_NOT_FOUND'
      });
    }
  }

  // Setup 2FA
  async setup2FA(req, res) {
    try {
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }

      const result = await mfaService.generate2FASecret(user.email);
      
      res.status(200).json({
        success: true,
        message: '2FA setup initiated',
        data: {
          secret: result.secret,
          qrCode: result.qrCode,
          backupCodes: result.backupCodes
        }
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: '2FA_SETUP_FAILED'
      });
    }
  }

  // Enable 2FA
  async enable2FA(req, res) {
    try {
      const { token } = req.body;
      const user = await User.findById(req.user.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }

      const isValid = mfaService.verifyTOTP(user.twoFactorSecret, token);
      if (!isValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid 2FA token',
          code: 'INVALID_2FA_TOKEN'
        });
      }

      // Enable 2FA for user
      user.twoFactorEnabled = true;
      await user.save();

      res.status(200).json({
        success: true,
        message: '2FA enabled successfully'
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'ENABLE_2FA_FAILED'
      });
    }
  }

  // Disable 2FA
  async disable2FA(req, res) {
    try {
      const { password, token } = req.body;
      const user = await User.findById(req.user.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid password',
          code: 'INVALID_PASSWORD'
        });
      }

      // If token provided, verify it
      if (token && user.twoFactorEnabled) {
        const isValidToken = mfaService.verifyTOTP(user.twoFactorSecret, token);
        if (!isValidToken) {
          return res.status(400).json({
            success: false,
            message: 'Invalid 2FA token',
            code: 'INVALID_2FA_TOKEN'
          });
        }
      }

      // Disable 2FA
      user.twoFactorEnabled = false;
      user.twoFactorSecret = null;
      user.backupCodes = [];
      await user.save();

      res.status(200).json({
        success: true,
        message: '2FA disabled successfully'
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'DISABLE_2FA_FAILED'
      });
    }
  }

  // Generate backup codes
  async generateBackupCodes(req, res) {
    try {
      const { password } = req.body;
      const user = await User.findById(req.user.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid password',
          code: 'INVALID_PASSWORD'
        });
      }

      const result = mfaService.generateBackupCodes();
      
      // Save backup codes to user
      user.backupCodes = result.backupCodes;
      await user.save();

      // Send backup codes via email
      const { send2FASetupEmail } = require('../services/email.service');
      await send2FASetupEmail(user.email, result.backupCodes);

      res.status(200).json({
        success: true,
        message: 'Backup codes generated and sent to email',
        backupCodes: result.backupCodes
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
        code: 'GENERATE_BACKUP_CODES_FAILED'
      });
    }
  }

  // Check 2FA status
  async check2FAStatus(req, res) {
    try {
      const user = await User.findById(req.user.id).select('twoFactorEnabled email');
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }

      res.status(200).json({
        success: true,
        data: {
          twoFactorEnabled: user.twoFactorEnabled,
          email: user.email
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
        code: 'CHECK_2FA_STATUS_FAILED'
      });
    }
  }

  // Get OTP status
  async getOTPStatus(req, res) {
    try {
      const { email, purpose } = req.query;
      
      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email is required',
          code: 'EMAIL_REQUIRED'
        });
      }

      const status = await getOTPStatus(email, purpose || 'login');
      
      res.status(200).json({
        success: true,
        data: status
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
        code: 'GET_OTP_STATUS_FAILED'
      });
    }
  }
}

module.exports = new AuthController();