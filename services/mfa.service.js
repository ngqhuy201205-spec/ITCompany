const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const crypto = require('crypto');
const User = require('../models/user.model');

class MFAService {
  // Generate TOTP secret for user
  generateSecret(userEmail) {
    return speakeasy.generateSecret({
      name: `IT Company Management (${userEmail})`,
      issuer: 'IT Company Management',
      length: 32
    });
  }

  // Generate QR code for TOTP setup
  async generateQRCode(secret) {
    try {
      const otpauthUrl = speakeasy.otpauthURL({
        secret: secret.base32,
        label: secret.name,
        issuer: secret.issuer
      });

      const qrCodeDataURL = await QRCode.toDataURL(otpauthUrl);
      return qrCodeDataURL;
    } catch (error) {
      throw new Error('Failed to generate QR code');
    }
  }

  // Verify TOTP token
  verifyToken(token, secret) {
    return speakeasy.totp.verify({
      secret: secret,
      encoding: 'base32',
      token: token,
      window: 2, // Allow 2 time steps before and after current time
      time: Math.floor(Date.now() / 1000)
    });
  }

  // Enable 2FA for user
  async enable2FA(userId, token) {
    try {
      const user = await User.findById(userId);
      
      if (!user) {
        throw new Error('User not found');
      }

      if (!user.twoFactorSecret) {
        throw new Error('2FA setup not initiated');
      }

      // Verify the token
      const isValid = this.verifyToken(token, user.twoFactorSecret);
      
      if (!isValid) {
        throw new Error('Invalid verification code');
      }

      // Generate backup codes
      const backupCodes = this.generateBackupCodes();
      const bcrypt = require('bcryptjs');
      const hashedBackupCodes = await Promise.all(backupCodes.map(code => bcrypt.hash(code, 10)));

      // Enable 2FA and save backup codes
      await User.findByIdAndUpdate(userId, {
        twoFactorEnabled: true,
        backupCodes: hashedBackupCodes,
        emailVerified: true // Mark email as verified when 2FA is enabled
      });

      return {
        success: true,
        backupCodes: backupCodes, // Return raw codes to user ONCE
        message: '2FA enabled successfully'
      };

    } catch (error) {
      throw error;
    }
  }

  // Disable 2FA for user
  async disable2FA(userId, password, token) {
    try {
      const user = await User.findById(userId).select('+password');
      
      if (!user) {
        throw new Error('User not found');
      }

      if (!user.twoFactorEnabled) {
        throw new Error('2FA is not enabled');
      }

      // Verify password
      const bcrypt = require('bcryptjs');
      const isPasswordValid = await bcrypt.compare(password, user.password);
      
      if (!isPasswordValid) {
        throw new Error('Invalid password');
      }

      // Verify TOTP token
      if (token) {
        const isValid = this.verifyToken(token, user.twoFactorSecret);
        if (!isValid) {
          throw new Error('Invalid verification code');
        }
      }

      // Disable 2FA
      await User.findByIdAndUpdate(userId, {
        twoFactorEnabled: false,
        twoFactorSecret: undefined,
        backupCodes: []
      });

      return {
        success: true,
        message: '2FA disabled successfully'
      };

    } catch (error) {
      throw error;
    }
  }

  // Verify backup code
  async verifyBackupCode(userId, backupCode) {
    try {
      const user = await User.findById(userId);
      
      if (!user) {
        throw new Error('User not found');
      }

      if (!user.backupCodes || user.backupCodes.length === 0) {
        throw new Error('No backup codes available');
      }

      // Find and remove the used backup code using bcrypt verify
      const bcrypt = require('bcryptjs');
      let validCodeIndex = -1;
      
      for (let i = 0; i < user.backupCodes.length; i++) {
        const isValid = await bcrypt.compare(backupCode, user.backupCodes[i]);
        if (isValid) {
          validCodeIndex = i;
          break;
        }
      }
      
      if (validCodeIndex === -1) {
        throw new Error('Invalid backup code');
      }

      // Remove the used backup code
      user.backupCodes.splice(validCodeIndex, 1);
      await user.save();

      return {
        success: true,
        remainingCodes: user.backupCodes.length,
        message: 'Backup code verified successfully'
      };

    } catch (error) {
      throw error;
    }
  }

  // Generate backup codes
  generateBackupCodes() {
    const codes = [];
    for (let i = 0; i < 10; i++) {
      codes.push(crypto.randomBytes(4).toString('hex').toUpperCase());
    }
    return codes;
  }

  // Regenerate backup codes
  async regenerateBackupCodes(userId, password) {
    try {
      const user = await User.findById(userId).select('+password');
      
      if (!user) {
        throw new Error('User not found');
      }

      if (!user.twoFactorEnabled) {
        throw new Error('2FA is not enabled');
      }

      // Verify password
      const bcrypt = require('bcryptjs');
      const isPasswordValid = await bcrypt.compare(password, user.password);
      
      if (!isPasswordValid) {
        throw new Error('Invalid password');
      }

      // Generate new backup codes
      const newBackupCodes = this.generateBackupCodes();
      const hashedBackupCodes = await Promise.all(newBackupCodes.map(code => bcrypt.hash(code, 10)));

      // Update user with new backup codes
      await User.findByIdAndUpdate(userId, {
        backupCodes: hashedBackupCodes
      });

      return {
        success: true,
        backupCodes: newBackupCodes, // Only return raw ONCE
        message: 'Backup codes regenerated successfully'
      };

    } catch (error) {
      throw error;
    }
  }

  // Check if user needs 2FA verification
  async check2FARequirement(userId) {
    try {
      const user = await User.findById(userId);
      
      if (!user) {
        throw new Error('User not found');
      }

      return {
        requires2FA: user.twoFactorEnabled,
        twoFactorEnabled: user.twoFactorEnabled,
        hasBackupCodes: user.backupCodes && user.backupCodes.length > 0
      };

    } catch (error) {
      throw error;
    }
  }

  // Generate temporary 2FA session token (for login flow)
  generate2FASessionToken(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    
    // Store this in a temporary cache or database with expiration
    // For now, we'll use a simple approach - in production, use Redis
    const sessionData = {
      userId: userId,
      token: token,
      expiresAt: Date.now() + (5 * 60 * 1000), // 5 minutes
      purpose: '2fa_verification'
    };

    return sessionData;
  }

  // Verify 2FA session token
  verify2FASessionToken(token) {
    // In production, verify against your cache/database
    // For now, this is a placeholder
    return true;
  }
}

module.exports = new MFAService();
