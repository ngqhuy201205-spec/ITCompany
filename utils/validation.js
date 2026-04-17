const Joi = require('joi');

// Common validation patterns
const commonPatterns = {
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  }),
  password: Joi.string().min(8).max(128).required().messages({
    'string.min': 'Password must be at least 8 characters long',
    'string.max': 'Password must not exceed 128 characters',
    'any.required': 'Password is required'
  }),
  name: Joi.string().min(2).max(50).trim().required().messages({
    'string.min': 'Name must be at least 2 characters long',
    'string.max': 'Name must not exceed 50 characters',
    'any.required': 'Name is required'
  }),
  department: Joi.string().min(2).max(50).trim().required().messages({
    'string.min': 'Department must be at least 2 characters long',
    'string.max': 'Department must not exceed 50 characters',
    'any.required': 'Department is required'
  }),
  phone: Joi.string().pattern(/^[+]?[\d\s\-\(\)]+$/).optional().messages({
    'string.pattern.base': 'Please provide a valid phone number'
  }),
  position: Joi.string().min(2).max(50).trim().optional().messages({
    'string.min': 'Position must be at least 2 characters long',
    'string.max': 'Position must not exceed 50 characters'
  }),
  bio: Joi.string().max(500).optional().messages({
    'string.max': 'Bio must not exceed 500 characters'
  }),
  role: Joi.string().valid('admin', 'manager', 'employee', 'locked').messages({
    'any.only': 'Role must be one of: admin, manager, employee, locked'
  }),
  mongoId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
    'string.pattern.base': 'Invalid ID format',
    'any.required': 'ID is required'
  }),
  token: Joi.string().required().messages({
    'any.required': 'Token is required'
  }),
  totpToken: Joi.string().pattern(/^\d{6}$/).required().messages({
    'string.pattern.base': 'TOTP token must be 6 digits',
    'any.required': 'TOTP token is required'
  }),
  backupCode: Joi.string().pattern(/^[A-F0-9]{8}$/).required().messages({
    'string.pattern.base': 'Backup code must be 8 characters (alphanumeric)',
    'any.required': 'Backup code is required'
  })
};

// Validation schemas
const schemas = {
  // Authentication schemas
  register: Joi.object({
    name: commonPatterns.name,
    email: commonPatterns.email,
    password: Joi.string().min(8).max(128).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).required().messages({
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, and one number',
      'string.min': 'Password must be at least 8 characters long',
      'string.max': 'Password must not exceed 128 characters',
      'any.required': 'Password is required'
    }),
    department: commonPatterns.department,
    phone: commonPatterns.phone,
    position: commonPatterns.position,
    bio: commonPatterns.bio
  }),

  login: Joi.object({
    email: commonPatterns.email,
    password: Joi.string().required().messages({
      'any.required': 'Password is required'
    })
  }),

  verify2FA: Joi.object({
    tempToken: commonPatterns.token,
    email: commonPatterns.email,
    password: Joi.string().allow('').optional().messages({
      'any.required': 'Password is required'
    }),
    twoFactorToken: commonPatterns.totpToken.optional(),
    backupCode: commonPatterns.backupCode.optional()
  }).xor('twoFactorToken', 'backupCode').messages({
    'object.xor': 'Provide either TOTP token or backup code, not both'
  }),

  refreshToken: Joi.object({
    refreshToken: commonPatterns.token
  }),

  forgotPassword: Joi.object({
    email: commonPatterns.email
  }),

  resetPassword: Joi.object({
    token: commonPatterns.token,
    newPassword: Joi.string().min(8).max(128).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).required().messages({
      'string.pattern.base': 'New password must contain at least one uppercase letter, one lowercase letter, and one number',
      'string.min': 'New password must be at least 8 characters long',
      'string.max': 'New password must not exceed 128 characters',
      'any.required': 'New password is required'
    })
  }),

  verifyEmail: Joi.object({
    token: commonPatterns.token
  }),

  changePassword: Joi.object({
    currentPassword: Joi.string().required().messages({
      'any.required': 'Current password is required'
    }),
    newPassword: Joi.string().min(8).max(128).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).required().messages({
      'string.pattern.base': 'New password must contain at least one uppercase letter, one lowercase letter, and one number',
      'string.min': 'New password must be at least 8 characters long',
      'string.max': 'New password must not exceed 128 characters',
      'any.required': 'New password is required'
    })
  }),

  // 2FA schemas
  enable2FA: Joi.object({
    token: commonPatterns.totpToken
  }),

  disable2FA: Joi.object({
    password: Joi.string().required().messages({
      'any.required': 'Password is required to disable 2FA'
    }),
    token: commonPatterns.totpToken.optional()
  }),

  generateBackupCodes: Joi.object({
    password: Joi.string().required().messages({
      'any.required': 'Password is required to generate backup codes'
    })
  }),

  // Post schemas
  createPost: Joi.object({
    content: Joi.string().min(1).max(2000).required().messages({
      'string.min': 'Content cannot be empty',
      'string.max': 'Content must not exceed 2000 characters',
      'any.required': 'Content is required'
    }),
    group: commonPatterns.mongoId.optional(),
    isPinned: Joi.boolean().default(false),
    media: Joi.array().items(Joi.string().uri()).max(10).optional().messages({
      'array.max': 'Maximum 10 media files allowed',
      'string.uri': 'Media must be valid URLs'
    })
  }),

  updatePost: Joi.object({
    content: Joi.string().min(1).max(2000).optional().messages({
      'string.min': 'Content cannot be empty',
      'string.max': 'Content must not exceed 2000 characters'
    }),
    isPinned: Joi.boolean().optional(),
    media: Joi.array().items(Joi.string().uri()).max(10).optional().messages({
      'array.max': 'Maximum 10 media files allowed',
      'string.uri': 'Media must be valid URLs'
    })
  }),

  // Group schemas
  createGroup: Joi.object({
    name: Joi.string().min(2).max(50).trim().required().messages({
      'string.min': 'Group name must be at least 2 characters long',
      'string.max': 'Group name must not exceed 50 characters',
      'any.required': 'Group name is required'
    }),
    description: Joi.string().max(500).optional().messages({
      'string.max': 'Description must not exceed 500 characters'
    })
  }),

  updateGroup: Joi.object({
    name: Joi.string().min(2).max(50).trim().optional().messages({
      'string.min': 'Group name must be at least 2 characters long',
      'string.max': 'Group name must not exceed 50 characters'
    }),
    description: Joi.string().max(500).optional().messages({
      'string.max': 'Description must not exceed 500 characters'
    })
  }),

  // Message schemas
  createMessage: Joi.object({
    content: Joi.string().min(1).max(1000).required().messages({
      'string.min': 'Message content cannot be empty',
      'string.max': 'Message content must not exceed 1000 characters',
      'any.required': 'Message content is required'
    }),
    receiverId: commonPatterns.mongoId.optional(),
    groupId: commonPatterns.mongoId.optional()
  }).xor('receiverId', 'groupId').messages({
    'object.xor': 'Message must be sent to either a user or a group, not both'
  }),

  // Comment schemas
  createComment: Joi.object({
    content: Joi.string().min(1).max(500).required().messages({
      'string.min': 'Comment content cannot be empty',
      'string.max': 'Comment content must not exceed 500 characters',
      'any.required': 'Comment content is required'
    }),
    postId: commonPatterns.mongoId,
    parentId: commonPatterns.mongoId.optional()
  }),

  updateComment: Joi.object({
    content: Joi.string().min(1).max(500).required().messages({
      'string.min': 'Comment content cannot be empty',
      'string.max': 'Comment content must not exceed 500 characters',
      'any.required': 'Comment content is required'
    })
  }),

  // User profile schemas
  updateProfile: Joi.object({
    name: commonPatterns.name.optional(),
    phone: commonPatterns.phone.optional(),
    position: commonPatterns.position.optional(),
    bio: commonPatterns.bio.optional(),
    avatar: Joi.string().uri().optional().messages({
      'string.uri': 'Avatar must be a valid URL'
    })
  }),

  // Query parameter schemas
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1).messages({
      'number.base': 'Page must be a number',
      'number.integer': 'Page must be an integer',
      'number.min': 'Page must be at least 1'
    }),
    limit: Joi.number().integer().min(1).max(100).default(10).messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit must not exceed 100'
    }),
    search: Joi.string().max(100).optional().messages({
      'string.max': 'Search term must not exceed 100 characters'
    }),
    sort: Joi.string().valid('createdAt', '-createdAt', 'updatedAt', '-updatedAt').default('-createdAt').messages({
      'any.only': 'Sort must be one of: createdAt, -createdAt, updatedAt, -updatedAt'
    })
  })
};

// Validation middleware factory
const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const data = source === 'query' ? req.query : source === 'params' ? req.params : req.body;
    
    const { error, value } = schema.validate(data, {
      abortEarly: false, // Return all validation errors
      stripUnknown: true, // Remove unknown fields
      convert: true // Convert types automatically
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context.value
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        errors: errors
      });
    }

    // Replace the request data with validated and cleaned data
    if (source === 'query') {
      req.query = value;
    } else if (source === 'params') {
      req.params = value;
    } else {
      req.body = value;
    }

    next();
  };
};

module.exports = {
  schemas,
  validate,
  commonPatterns
};
