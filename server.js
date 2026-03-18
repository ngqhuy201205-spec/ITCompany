require('dotenv').config();
const express = require("express");
const path = require("path");
const cors = require('cors');
const helmet = require('helmet');
const http = require('http');
const connectDB = require('./config/db');
const authMiddleware = require('./middlewares/auth.middleware');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: [process.env.CLIENT_URL || 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
connectSrc: ["'self'"],
      scriptSrc: ["'self'"]
    }
  }
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// RESTful API v1 Routes
const authRoute = require('./routes/auth.route');
const userRoute = require('./routes/user.route');
const postRoute = require('./routes/post.route');
const commentRoute = require('./routes/comment.route');
const reactionRoute = require('./routes/reaction.route');
const groupRoute = require('./routes/group.route');
const messageRoute = require('./routes/message.route');
const notificationRoute = require('./routes/notification.route');
const documentRoute = require('./routes/document.route');

app.use('/api/v1/auth', authRoute);
app.use('/api/v1/users', authMiddleware, userRoute);
app.use('/api/v1/posts', authMiddleware, postRoute);
app.use('/api/v1/comments', authMiddleware, commentRoute);
app.use('/api/v1/reactions', authMiddleware, reactionRoute);
app.use('/api/v1/groups', authMiddleware, groupRoute);
app.use('/api/v1/messages', authMiddleware, messageRoute);
app.use('/api/v1/notifications', authMiddleware, notificationRoute);
app.use('/api/v1/documents', authMiddleware, documentRoute);

// Static frontend (always serve SPA)
app.use(express.static(path.join(__dirname, "client/dist")));
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, "client/dist/index.html"));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// Socket.io setup
const server = http.createServer(app);
const io = require('socket.io')(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});
require('./sockets/chat.socket')(io);

connectDB();

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

