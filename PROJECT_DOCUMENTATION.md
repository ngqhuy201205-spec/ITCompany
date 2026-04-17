# Tài liệu toàn bộ dự án IT Company Management

## Tổng quan

Dự án IT Company Management là một hệ thống quản lý công ty công nghệ đầy đủ tính năng, bao gồm:
- Backend API với Node.js/Express và MongoDB
- Frontend React với TypeScript và Vite
- Authentication với 2FA và Gmail OTP
- Real-time communication với Socket.IO
- File management và document sharing
- Social features (posts, comments, likes)
- Group management và events

---

## 🏗️ Kiến trúc dự án

### Backend (Node.js/Express)
```
ITCompanyManagement/
├── server.js                 # Main server entry point
├── config/
│   └── db.js              # MongoDB connection
├── models/                  # Mongoose data models
│   ├── user.model.js
│   ├── post.model.js
│   ├── group.model.js
│   ├── message.model.js
│   ├── comment.model.js
│   └── document.model.js
├── controllers/              # Business logic handlers
│   ├── authController.js
│   ├── post.controller.js
│   ├── user.controller.js
│   ├── group.controller.js
│   ├── message.controller.js
│   └── document.controller.js
├── services/               # Business services
│   ├── auth.service.js       # Authentication & JWT
│   ├── email.service.js      # Gmail OTP emails
│   ├── otp.service.js        # OTP generation & verification
│   └── mfa.service.js       # 2FA TOTP management
├── routes/                 # API route definitions
│   ├── auth.route.js
│   ├── post.route.js
│   ├── user.route.js
│   ├── group.route.js
│   ├── message.route.js
│   └── document.route.js
├── middlewares/            # Express middleware
│   ├── auth.middleware.js     # JWT verification
│   └── error.middleware.js   # Error handling
└── utils/
    └── validation.js        # Joi validation schemas
```

### Frontend (React/TypeScript)
```
client/
├── src/
│   ├── pages/              # Main application pages
│   │   ├── Login.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Profile.tsx
│   │   ├── Groups.tsx
│   │   ├── Messages.tsx
│   │   ├── Documents.tsx
│   │   ├── Events.tsx
│   │   └── Admin.tsx
│   ├── components/         # Reusable UI components
│   │   ├── Layout.tsx
│   │   ├── ProtectedRoute.tsx
│   │   └── AuthContext.tsx
│   ├── App.tsx           # Main app component with routing
│   ├── main.tsx          # React app entry point
│   └── index.css         # Global styles
├── package.json
├── vite.config.ts        # Vite configuration
└── index.html           # HTML template
```

---

## 🔐 Authentication & Security

### Features implemented:

1. **Multi-factor Authentication (2FA)**
   - TOTP (Time-based One-Time Password) với Speakeasy
   - QR code generation cho mobile apps
   - Backup codes generation
   - Enable/disable 2FA functionality

2. **Gmail OTP Integration**
   - OTP generation cho email verification
   - OTP cho login 2FA
   - OTP cho password reset
   - Rate limiting (30 seconds cooldown)
   - OTP expiration (5 minutes)
   - Max 3 attempts per OTP

3. **JWT Token System**
   - Access tokens (15 minutes expiry)
   - Refresh tokens (7 days expiry)
   - Secure token generation
   - Token blacklist on logout

4. **Account Security**
   - Password hashing với bcrypt
   - Account locking sau 5 failed attempts (2 hours)
   - Email verification requirement
   - Role-based access control (RBAC)

### User Roles:
- `admin` - Full system access
- `manager` - Department management
- `employee` - Standard user access
- `locked` - Suspended account

---

## 📊 Core Features

### 1. User Management
```javascript
// API Endpoints
GET    /api/users           // Lấy danh sách users
GET    /api/users/:id       // Lấy user theo ID
POST   /api/users           // Tạo user mới
PUT    /api/users/:id       // Cập nhật user
DELETE /api/users/:id       // Xóa user
```

**Features:**
- User profiles với avatar, position, department
- Online/offline status tracking
- Last login timestamp
- Account activity monitoring

### 2. Posts & Social Feed
```javascript
// API Endpoints
GET    /api/posts           // Lấy danh sách posts
GET    /api/posts/:id       // Lấy post chi tiết
POST   /api/posts           // Tạo post mới
PUT    /api/posts/:id       // Cập nhật post
DELETE /api/posts/:id       // Xóa post
POST   /api/posts/:id/like  // Like/unlike post
GET    /api/posts/:id/comments // Lấy comments của post
POST   /api/posts/:id/comments // Tạo comment
```

**Features:**
- Rich text posts với media support
- Image và file uploads
- Post categorization
- Pinned posts cho announcements
- Share posts đến groups
- Like và comment system
- Content moderation với keyword filtering
- Mention notifications (@username)

### 3. Group Management
```javascript
// API Endpoints
GET    /api/groups           // Lấy danh sách groups
GET    /api/groups/:id       // Lấy group chi tiết
POST   /api/groups           // Tạo group mới
PUT    /api/groups/:id       // Cập nhật group
DELETE /api/groups/:id       // Xóa group
POST   /api/groups/:id/join  // Tham gia group
POST   /api/groups/:id/leave // Rời group
GET    /api/groups/:id/members // Lấy members
POST   /api/groups/:id/members // Thêm member
DELETE /api/groups/:id/members/:userId // Xóa member
```

**Features:**
- Private/Public groups
- Group member management
- Role-based permissions trong groups (Manager, Member)
- Group posts và discussions
- Member invitations

### 4. Messaging System
```javascript
// API Endpoints
GET    /api/messages                    // Lấy danh sách messages
GET    /api/messages/:id              // Lấy message chi tiết
POST   /api/messages                    // Gửi message mới
PUT    /api/messages/:id              // Cập nhật message
DELETE /api/messages/:id              // Xóa message
GET    /api/messages/conversation/:userId // Lấy conversation với user
GET    /api/messages/group/:groupId     // Lấy group messages
```

**Features:**
- Direct messages (1-1)
- Group messages
- File attachment support
- Message read status
- Real-time messaging với Socket.IO
- Message history với pagination

### 5. Document Management
```javascript
// API Endpoints
GET    /api/documents        // Lấy danh sách documents
GET    /api/documents/:id    // Lấy document chi tiết
POST   /api/documents        // Upload document
PUT    /api/documents/:id    // Cập nhật document
DELETE /api/documents/:id    // Xóa document
```

**Features:**
- File uploads với Multer
- Document categorization
- Group-based document sharing
- Version control support
- Download tracking
- File type validation

### 6. Event Management
```javascript
// API Endpoints
GET    /api/events           // Lấy danh sách events
GET    /api/events/:id       // Lấy event chi tiết
POST   /api/events           // Tạo event mới
PUT    /api/events/:id       // Cập nhật event
DELETE /api/events/:id       // Xóa event
POST   /api/events/:id/join  // Tham gia event
POST   /api/events/:id/leave // Rời event
GET    /api/events/:id/participants // Lấy participants
```

**Features:**
- Event creation với details
- Location-based events
- Time-based scheduling
- Event invitations
- RSVP system (Going, Not Going, Maybe)
- Calendar integration
- Event reminders

### 7. Notification System
```javascript
// API Endpoints
GET    /api/notifications           // Lấy notifications
POST   /api/notifications/read-all  // Đánh dấu tất cả đã đọc
POST   /api/notifications/:id/read // Đánh dấu đã đọc
```

**Features:**
- Real-time notifications với Socket.IO
- Notification types:
  - Mentions (@username)
  - Likes trên posts/comments
  - New comments
  - Group invitations
  - Event invitations
  - Document shares
- Notification preferences
- Read/unread status

---

## 🛡️ Security Features

### 1. Rate Limiting
- Global rate limiting: 100 requests/15 minutes
- Auth rate limiting: 5 requests/15 minutes
- OTP rate limiting: 30 seconds cooldown

### 2. Input Validation
- Joi schemas cho tất cả API endpoints
- SQL injection prevention
- XSS protection với Helmet
- File upload validation

### 3. CORS Configuration
- Configurable allowed origins
- Credentials support
- Pre-flight request handling

### 4. Error Handling
- Centralized error middleware
- Structured error responses
- Development vs production error details
- Logging và monitoring

---

## 💾 Database Schema

### User Collection
```javascript
{
  _id: ObjectId,
  name: String,
  email: String (unique),
  password: String (hashed),
  role: String (admin|manager|employee|locked),
  department: String,
  avatar: String,
  phone: String,
  position: String,
  bio: String,
  status: String (online|offline),
  lastLogin: Date,
  loginAttempts: Number,
  lockUntil: Date,
  emailVerified: Boolean,
  twoFactorEnabled: Boolean,
  twoFactorSecret: String,
  backupCodes: [String],
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### Post Collection
```javascript
{
  _id: ObjectId,
  author: ObjectId (ref: User),
  content: String,
  media: [String],
  group: ObjectId (ref: Group),
  isPinned: Boolean,
  status: String (approved|pending|rejected),
  createdAt: Date,
  updatedAt: Date
}
```

### Group Collection
```javascript
{
  _id: ObjectId,
  name: String,
  description: String,
  createdBy: ObjectId (ref: User),
  admin: ObjectId (ref: User),
  members: [ObjectId] (ref: User),
  private: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### Message Collection
```javascript
{
  _id: ObjectId,
  sender: ObjectId (ref: User),
  receiver: ObjectId (ref: User),
  group: ObjectId (ref: Group),
  content: String,
  type: String (text|image|file),
  fileUrl: String,
  createdAt: Date,
  updatedAt: Date
}
```

---

## 🔌 Real-time Features (Socket.IO)

### Events Implemented:
```javascript
// Client-side
socket.on('notification', (notification) => {
  // Handle real-time notifications
});

socket.on('message', (message) => {
  // Handle real-time messages
});

socket.on('user_status', (data) => {
  // Handle user online/offline status
});
```

### Features:
- Real-time notifications
- Live messaging
- User presence tracking
- Typing indicators
- Online status updates

---

## 📧 Email Templates

### OTP Email Template
```html
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; }
        .container { max-width: 600px; margin: 0 auto; }
        .header { background: #4f46e5; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; }
        .otp { font-size: 24px; font-weight: bold; color: #4f46e5; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>IT Company Management</h1>
            <p>Xác thực mã OTP</p>
        </div>
        <div class="content">
            <h3>Mã OTP của bạn là:</h3>
            <p class="otp">{{OTP}}</p>
            <p>Mã có hiệu lực trong 5 phút.</p>
        </div>
        <div class="footer">
            <p>Nếu bạn không yêu cầu mã này, vui lòng bỏ qua.</p>
        </div>
    </div>
</body>
</html>
```

---

## 🎨 Frontend Features

### UI/UX Components:
- **Responsive Design**: Mobile-first approach
- **Dark/Light Theme**: Theme switching support
- **Loading States**: Skeleton loaders và spinners
- **Error Handling**: User-friendly error messages
- **Form Validation**: Real-time validation feedback
- **Navigation**: Breadcrumb và sidebar navigation
- **Search**: Global search functionality
- **File Upload**: Drag-and-drop file upload
- **Rich Text Editor**: WYSIWYG editor cho posts
- **Image Gallery**: Modal-based image viewer
- **Infinite Scroll**: Pagination cho large datasets

### Pages Implemented:
1. **Authentication**:
   - Login với 2FA support
   - Registration với email verification
   - Forgot password flow
   - 2FA setup QR code

2. **Dashboard**:
   - Activity feed
   - Quick stats
   - Recent notifications
   - Navigation shortcuts

3. **Profile Management**:
   - Profile information editing
   - Avatar upload
   - Password change
   - 2FA settings
   - Account preferences

4. **Group Management**:
   - Group creation
   - Member management
   - Group settings
   - Group posts feed

5. **Communication**:
   - Real-time messaging interface
   - Conversation list
   - Group chats
   - File sharing trong messages

6. **Document Management**:
   - File upload interface
   - Document viewer
   - Folder organization
   - Version history

7. **Admin Panel**:
   - User management
   - Content moderation
   - System statistics
   - Security settings

---

## 🔧 Configuration

### Environment Variables:
```bash
# Server Configuration
NODE_ENV=development|production
PORT=3000
CLIENT_URL=http://localhost:5173

# Database
MONGODB_URI=mongodb://localhost:27017/itcompany

# Security
JWT_SECRET=your-super-secret-jwt-key-min32chars-change-this
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Email Configuration
EMAIL_USER=yourgmail@gmail.com
EMAIL_PASS=your-app-password-here

# Frontend
CLIENT_PORT=5173
VITE_API_URL=http://localhost:3000/api
```

### Development Setup:
```bash
# Backend development
npm run server

# Frontend development  
npm run client

# Full development (both)
npm run dev

# Production build
npm run build
npm start
```

---

## 📊 Analytics & Monitoring

### Implemented Features:
1. **User Activity Tracking**
   - Login/logout timestamps
   - Page visits
   - Feature usage statistics

2. **Content Analytics**
   - Post engagement metrics
   - Document download tracking
   - Group activity statistics

3. **System Monitoring**
   - API response times
   - Error rate tracking
   - Database performance metrics

4. **Security Monitoring**
   - Failed login attempts
   - Suspicious activity detection
   - Rate limiting violations

---

## 🚀 Deployment

### Production Configuration:
1. **Backend Deployment**
   - Environment variables configuration
   - MongoDB connection string
   - SSL/TLS setup
   - Process management (PM2)

2. **Frontend Deployment**
   - Static file serving
   - API proxy configuration
   - Asset optimization
   - CDN integration

### Docker Support:
```dockerfile
# Backend Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]

# Frontend Dockerfile  
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

---

## 🔄 API Integration Examples

### Authentication Flow:
```javascript
// 1. Login
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "password123"
}

// Response (2FA enabled)
{
  "success": true,
  "requiresTwoFactor": true,
  "tempToken": "jwt_temp_token",
  "message": "Vui lòng nhập mã OTP"
}

// 2. Verify OTP
POST /api/auth/verify-otp
{
  "tempToken": "jwt_temp_token",
  "email": "user@example.com", 
  "password": "password123",
  "twoFactorToken": "123456"
}

// Response
{
  "success": true,
  "user": { /* user data */ },
  "tokens": {
    "accessToken": "jwt_access_token",
    "refreshToken": "jwt_refresh_token"
  }
}
```

### Real-time Messaging:
```javascript
// Client setup
import io from 'socket.io-client';

const socket = io('http://localhost:3000');

// Join room
socket.emit('join_room', { userId: 'user123' });

// Send message
socket.emit('send_message', {
  receiverId: 'user456',
  content: 'Hello!'
});

// Listen for messages
socket.on('receive_message', (message) => {
  console.log('New message:', message);
});
```

---

## 🎯 Future Enhancements

### Planned Features:
1. **Advanced Analytics**
   - User behavior tracking
   - Content performance metrics
   - Business intelligence dashboard

2. **Mobile Application**
   - React Native mobile app
   - Push notifications
   - Offline support

3. **Advanced Security**
   - Biometric authentication
   - Advanced threat detection
   - Audit logging

4. **Integration Features**
   - Calendar integration (Google Calendar, Outlook)
   - Third-party authentication (Google, Microsoft)
   - API webhooks

5. **Performance Optimizations**
   - Database indexing optimization
   - Caching layer (Redis)
   - CDN implementation
   - Load balancing

---

## 📞 Support & Maintenance

### Troubleshooting Guide:
1. **Common Issues**
   - Database connection failures
   - Authentication token issues
   - File upload problems
   - Real-time connection issues

2. **Performance Optimization**
   - Database query optimization
   - Frontend bundle size reduction
   - Image optimization
   - Caching strategies

3. **Security Best Practices**
   - Regular security audits
   - Dependency updates
   - Environment variable security
   - Backup procedures

---

## 📈 Success Metrics

### KPIs Tracked:
1. **User Engagement**
   - Daily active users
   - Session duration
   - Feature adoption rate

2. **System Performance**
   - API response time < 200ms
   - Uptime > 99.9%
   - Error rate < 0.1%

3. **Business Metrics**
   - User retention rate
   - Content creation rate
   - Collaboration metrics

---

Dự án IT Company Management là một hệ thống hoàn chỉnh với đầy đủ tính năng enterprise-grade, sẵn sàng cho production deployment và scaling.
