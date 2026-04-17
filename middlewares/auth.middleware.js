const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

// Enhanced JWT middleware with proper validation and security
module.exports = async (req, res, next) => {
  try {
    // Check if token exists in Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: "Access token required",
        code: "TOKEN_MISSING"
      });
    }

    const token = authHeader.split(' ')[1];

    // Validate token format (basic check for JWT structure)
    if (!token || token.split('.').length !== 3) {
      return res.status(401).json({
        success: false,
        message: "Invalid token format",
        code: "TOKEN_INVALID_FORMAT"
      });
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'], // Specify algorithm to prevent algorithm confusion attacks
      maxAge: '24h' // Token should not be older than 24 hours
    });

    // Check if user still exists
    const user = await User.findById(decoded.id).select('-password -twoFactorSecret -backupCodes');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
        code: "USER_NOT_FOUND"
      });
    }

    // Check if user account is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account is deactivated",
        code: "ACCOUNT_DEACTIVATED"
      });
    }

    // Check if account is locked
    if (user.isLocked) {
      return res.status(423).json({
        success: false,
        message: "Account is temporarily locked due to multiple failed login attempts",
        code: "ACCOUNT_LOCKED",
        lockUntil: user.lockUntil
      });
    }

    // Check if email is verified (for certain operations)
    if (!user.emailVerified && req.path !== '/verify-email' && req.path !== '/resend-verification') {
      return res.status(403).json({
        success: false,
        message: "Email verification required",
        code: "EMAIL_NOT_VERIFIED"
      });
    }

    // Update last activity timestamp
    user.lastLogin = new Date();
    await user.save();

    // Attach user to request object
    req.user = {
      id: user._id,
      email: user.email,
      role: user.role,
      department: user.department,
      twoFactorEnabled: user.twoFactorEnabled,
      emailVerified: user.emailVerified
    };

    // Add token info for potential refresh
    req.tokenInfo = {
      iat: decoded.iat,
      exp: decoded.exp
    };

    next();

  } catch (error) {
    console.error('Auth middleware error:', error);

    // Handle specific JWT errors
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: "Token has expired",
        code: "TOKEN_EXPIRED",
        expiredAt: error.expiredAt
      });
    }

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: "Invalid token signature",
        code: "TOKEN_INVALID"
      });
    }

    if (error.name === 'NotBeforeError') {
      return res.status(401).json({
        success: false,
        message: "Token not active yet",
        code: "TOKEN_NOT_ACTIVE",
        notBefore: error.notBefore
      });
    }

    // Generic error
    return res.status(500).json({
      success: false,
      message: "Authentication error",
      code: "AUTH_ERROR"
    });
  }
};

// Optional middleware for 2FA verification
module.exports.require2FA = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
      code: "AUTH_REQUIRED"
    });
  }

  if (req.user.twoFactorEnabled) {
    return res.status(403).json({
      success: false,
      message: "Two-factor authentication required",
      code: "2FA_REQUIRED",
      requiresTwoFactor: true
    });
  }

  next();
};

// Middleware to check if user has required role(s)
module.exports.requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
        code: "AUTH_REQUIRED"
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions",
        code: "INSUFFICIENT_PERMISSIONS",
        requiredRoles: roles,
        userRole: req.user.role
      });
    }

    next();
  };
};