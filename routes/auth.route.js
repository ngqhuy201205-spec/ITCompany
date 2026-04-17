const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/auth.middleware');
const { validate, schemas, commonPatterns } = require('../utils/validation');
const Joi = require('joi');
const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

// Security: IP Rate limiters
const otpRequestLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.security.alert('RATE_LIMIT', 'IP bị giới hạn do gửi quá nhiều yêu cầu mã OTP', { ip: req.ip });
    res.status(429).json({ success: false, message: 'Too many requests, please try again later.', code: 'RATE_LIMIT_EXCEEDED' });
  }
});

const otpVerifyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Limit each IP to 10 OTP verifications per hour
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.security.alert('RATE_LIMIT', 'IP bị giới hạn do thử sai OTP quá nhiều lần', { ip: req.ip });
    res.status(429).json({ success: false, message: 'Too many verify attempts, please try again later.', code: 'RATE_LIMIT_EXCEEDED' });
  }
});

// Custom validation for send-otp endpoint
const sendOTPSchema = Joi.object({
  email: commonPatterns.email,
  purpose: Joi.string().valid('login', 'register', 'password_reset').default('login')
});

// Public routes (no authentication required)
router.post('/register', validate(schemas.register), authController.register);
router.post('/login', validate(schemas.login), authController.login);
router.post('/google', authController.googleLogin);
router.post('/verify-otp', otpVerifyLimiter, validate(schemas.verify2FA), authController.verifyOTP);
router.post('/send-otp', otpRequestLimiter, validate(sendOTPSchema), authController.sendOTP);
router.post('/refresh', validate(schemas.refreshToken), authController.refreshToken);
router.post('/forgot-password', validate(schemas.forgotPassword), authController.forgotPassword);
router.post('/reset-password', validate(schemas.resetPassword), authController.resetPassword);
router.post('/verify-email', validate(schemas.verifyEmail), authController.verifyEmail);
router.get('/otp-status', authController.getOTPStatus);

// Protected routes (authentication required)
router.use(authMiddleware); // Apply auth middleware to all routes below

router.post('/logout', authController.logout);
router.post('/change-password', validate(schemas.changePassword), authController.changePassword);
router.get('/profile', authController.getProfile);

// 2FA routes (authentication required)
router.post('/2fa/setup', authController.setup2FA);
router.post('/2fa/enable', validate(schemas.enable2FA), authController.enable2FA);
router.post('/2fa/disable', validate(schemas.disable2FA), authController.disable2FA);
router.post('/2fa/backup-codes', validate(schemas.generateBackupCodes), authController.generateBackupCodes);
router.get('/2fa/status', authController.check2FAStatus);

module.exports = router;