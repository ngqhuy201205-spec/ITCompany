// Global error handling middleware
const errorHandler = (error, req, res, next) => {
  console.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });

  // Default error response
  let statusCode = 500;
  let errorCode = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected error occurred';
  let details = null;

  // Handle specific error types
  if (error.name === 'ValidationError') {
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    message = 'Validation failed';
    
    // Handle Joi validation errors
    if (error.isJoi) {
      details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context.value
      }));
    } else {
      details = error.message;
    }
  }
  
  else if (error.name === 'CastError') {
    statusCode = 400;
    errorCode = 'INVALID_ID';
    message = 'Invalid ID format';
  }
  
  else if (error.code === 11000) {
    statusCode = 409;
    errorCode = 'DUPLICATE_VALUE';
    message = 'A record with this value already exists';
    
    // Extract the duplicate field
    const field = Object.keys(error.keyValue)[0];
    details = `The ${field} is already in use`;
  }
  
  else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    errorCode = 'INVALID_TOKEN';
    message = 'Invalid authentication token';
  }
  
  else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    errorCode = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired';
    details = {
      expiredAt: error.expiredAt
    };
  }
  
  else if (error.name === 'NotBeforeError') {
    statusCode = 401;
    errorCode = 'TOKEN_NOT_ACTIVE';
    message = 'Authentication token is not active yet';
    details = {
      notBefore: error.notBefore
    };
  }
  
  else if (error.name === 'MongoError' || error.name === 'MongoServerError') {
    if (error.code === 11000) {
      statusCode = 409;
      errorCode = 'DUPLICATE_VALUE';
      message = 'A record with this value already exists';
    } else {
      statusCode = 500;
      errorCode = 'DATABASE_ERROR';
      message = 'Database operation failed';
    }
  }
  
  else if (error.name === 'MongooseError') {
    statusCode = 500;
    errorCode = 'DATABASE_ERROR';
    message = 'Database operation failed';
  }
  
  else if (error.message && error.message.includes('not found')) {
    statusCode = 404;
    errorCode = 'RESOURCE_NOT_FOUND';
    message = error.message;
  }
  
  else if (error.message && error.message.includes('Unauthorized')) {
    statusCode = 401;
    errorCode = 'UNAUTHORIZED';
    message = error.message;
  }
  
  else if (error.message && error.message.includes('Forbidden')) {
    statusCode = 403;
    errorCode = 'FORBIDDEN';
    message = error.message;
  }
  
  else if (error.statusCode || error.status) {
    statusCode = error.statusCode || error.status;
    errorCode = error.code || 'CUSTOM_ERROR';
    message = error.message;
  }
  
  else if (error.message) {
    statusCode = 400;
    errorCode = 'BAD_REQUEST';
    message = error.message;
  }

  // Build error response
  const errorResponse = {
    success: false,
    message: message,
    code: errorCode,
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
    method: req.method
  };

  // Add details if available
  if (details) {
    errorResponse.details = details;
  }

  // Add stack trace in development
  if (process.env.NODE_ENV === 'development') {
    errorResponse.stack = error.stack;
  }

  // Log error for monitoring
  if (statusCode >= 500) {
    console.error('Server Error:', {
      error: error.message,
      stack: error.stack,
      request: {
        url: req.originalUrl,
        method: req.method,
        headers: req.headers,
        body: req.body,
        params: req.params,
        query: req.query
      }
    });
  }

  res.status(statusCode).json(errorResponse);
};

// Async error wrapper for catching unhandled promise rejections
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// 404 handler for undefined routes
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    code: 'ROUTE_NOT_FOUND',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });
};

module.exports = {
  errorHandler,
  asyncHandler,
  notFoundHandler
};