require('dotenv').config({ override: false });
if (process.env.NODE_ENV) {
  process.env.NODE_ENV = process.env.NODE_ENV.trim();
}
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const path = require('path');

// Import routes
const authRoutes = require('./routes/auth.route');
const postRoutes = require('./routes/post.route');
const groupRoutes = require('./routes/group.route');
const messageRoutes = require('./routes/message.route');
const notificationRoutes = require('./routes/notification.route');
const documentRoutes = require('./routes/document.route');
const commentRoutes = require('./routes/comment.route');
const reactionRoutes = require('./routes/reaction.route');
const userRoutes = require('./routes/user.route');

// Import middleware
const authMiddleware = require('./middlewares/auth.middleware');
const { errorHandler, notFoundHandler } = require('./middlewares/error.middleware');

// Connect to database
connectDB();

const app = express();

// Security middleware
app.use(helmet({
  crossOriginOpenerPolicy: { policy: "unsafe-none" },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://accounts.google.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://accounts.google.com"],
      frameSrc: ["'self'", "https://accounts.google.com"],
      connectSrc: ["'self'", "https://accounts.google.com"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs (increased for development)
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.',
    code: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting to all requests
app.use(limiter);

// Stricter rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Increased to 100 for development and testing
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
    code: 'AUTH_RATE_LIMIT_EXCEEDED'
  },
  skipSuccessfulRequests: true,
});

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      process.env.CLIENT_URL,
      'http://localhost:3000',
      'http://localhost:5173',
      'http://localhost:3001'
    ].filter(Boolean);
    
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count', 'X-Page-Count']
};

app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Serve frontend static files FIRST (before API routes)
if (process.env.NODE_ENV === 'production') {
  console.log('🌐 Serving frontend from:', path.join(__dirname, 'client', 'dist'));
  
  // Serve static files with proper MIME types
  app.use(express.static(path.join(__dirname, 'client', 'dist'), {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.js')) {
        res.setHeader('Content-Type', 'application/javascript');
      }
      if (filePath.endsWith('.css')) {
        res.setHeader('Content-Type', 'text/css');
      }
    }
  }));
}

// Static files (for uploads, etc.)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Favicon handler
app.get('/favicon.ico', (req, res) => {
  res.status(204).end(); // No content
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes
app.use('/api/auth', authLimiter, authRoutes);

// Enable other routes with auth middleware
app.use('/api/posts', authMiddleware, postRoutes);
app.use('/api/groups', authMiddleware, groupRoutes);
app.use('/api/messages', authMiddleware, messageRoutes);
app.use('/api/notifications', authMiddleware, notificationRoutes);
app.use('/api/documents', authMiddleware, documentRoutes);
app.use('/api/comments', authMiddleware, commentRoutes);
app.use('/api/reactions', authMiddleware, reactionRoutes);
app.use('/api/users', authMiddleware, userRoutes);

// API documentation endpoint (basic)
app.get('/api/docs', (req, res) => {
  res.json({
    success: true,
    message: 'IT Company Management API Documentation',
    version: '1.0.0',
    authentication: 'Bearer Token required for most endpoints',
    endpoints: {
      auth: {
        'POST /api/auth/register': 'Register new user',
        'POST /api/auth/login': 'Login user',
        'POST /api/auth/refresh': 'Refresh access token',
        'POST /api/auth/logout': 'Logout user',
        'POST /api/auth/forgot-password': 'Request password reset',
        'POST /api/auth/reset-password': 'Reset password',
        'POST /api/auth/verify-email': 'Verify email address',
        'POST /api/auth/change-password': 'Change password'
      },
      mfa: {
        'POST /api/auth/2fa/setup': 'Setup 2FA',
        'POST /api/auth/2fa/enable': 'Enable 2FA',
        'POST /api/auth/2fa/disable': 'Disable 2FA',
        'POST /api/auth/2fa/verify': 'Verify 2FA token',
        'POST /api/auth/2fa/backup-codes': 'Generate backup codes'
      },
      posts: {
        'GET /api/posts': 'Get all posts (with pagination)',
        'POST /api/posts': 'Create new post',
        'GET /api/posts/:id': 'Get post by ID',
        'PUT /api/posts/:id': 'Update post',
        'DELETE /api/posts/:id': 'Delete post'
      },
      groups: {
        'GET /api/groups': 'Get all groups',
        'POST /api/groups': 'Create new group',
        'GET /api/groups/:id': 'Get group by ID',
        'PUT /api/groups/:id': 'Update group',
        'DELETE /api/groups/:id': 'Delete group'
      },
      messages: {
        'GET /api/messages': 'Get all messages',
        'POST /api/messages': 'Send new message',
        'GET /api/messages/:id': 'Get message by ID',
        'PUT /api/messages/:id': 'Update message',
        'DELETE /api/messages/:id': 'Delete message'
      },
      notifications: {
        'GET /api/notifications': 'Get all notifications',
        'POST /api/notifications': 'Create notification',
        'PUT /api/notifications/:id/read': 'Mark notification as read',
        'DELETE /api/notifications/:id': 'Delete notification'
      },
      documents: {
        'GET /api/documents': 'Get all documents',
        'POST /api/documents': 'Upload document',
        'GET /api/documents/:id': 'Get document by ID',
        'PUT /api/documents/:id': 'Update document',
        'DELETE /api/documents/:id': 'Delete document'
      },
      comments: {
        'GET /api/comments': 'Get all comments',
        'POST /api/comments': 'Create comment',
        'PUT /api/comments/:id': 'Update comment',
        'DELETE /api/comments/:id': 'Delete comment'
      },
      reactions: {
        'POST /api/reactions': 'Add reaction',
        'DELETE /api/reactions/:id': 'Remove reaction'
      },
      users: {
        'GET /api/users': 'Get all users (admin only)',
        'GET /api/users/profile': 'Get current user profile',
        'PUT /api/users/profile': 'Update user profile',
        'GET /api/users/:id': 'Get user by ID'
      }
    }
  });
});

// Serve static assets from the React app
app.use(express.static(path.join(__dirname, 'client', 'dist')));

// Frontend fallback (MUST be after API routes)
app.use((req, res, next) => {
  // Skip API routes - let them be handled normally
  if (req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/health') || req.originalUrl === '/favicon.ico') {
    return next();
  }
  
  // If request is for a file that doesn't exist (and not an API route), serve index.html
  if (req.method === 'GET' && (req.headers.accept?.includes('text/html') || !req.originalUrl.includes('.'))) {
    console.log('📄 Serving frontend for:', req.originalUrl);
    return res.sendFile(path.join(__dirname, 'client', 'dist', 'index.html'));
  }
  
  next();
});

// Default route for development
if (process.env.NODE_ENV !== 'production') {
  app.get('/', (req, res) => {
    res.json({
      success: true,
      message: 'IT Company Management API is running 🚀',
      version: '1.0.0',
      documentation: '/api/docs',
      endpoints: {
        auth: '/api/auth',
        posts: '/api/posts',
        groups: '/api/groups',
        messages: '/api/messages',
        notifications: '/api/notifications',
        documents: '/api/documents',
        comments: '/api/comments',
        reactions: '/api/reactions',
        users: '/api/users'
      }
    });
  });
}

// 404 handler (must be before error handler)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    code: 'ROUTE_NOT_FOUND',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

// Global error handler (must be last)
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  process.exit(0);
});

// Start server
const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  const env = (process.env.NODE_ENV || 'development').trim();
  const isProduction = env === 'production';
  
  console.log(`🚀 Server running on: http://localhost:${PORT}`);
  console.log(`🔗 MongoDB: ${process.env.MONGODB_URI || 'mongodb://localhost:27017/itcompany'}`);
  
  if (isProduction) {
    console.log(`✅ Frontend and API running on same port!`);
  }
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err);
  server.close(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

module.exports = app;
