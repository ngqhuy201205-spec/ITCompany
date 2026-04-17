# Hướng dẫn chạy dự án trên cùng port 3000

## 🎯 Mục tiêu
Chạy cả backend API và frontend web trên **cùng một port 3000** để truy cập ứng dụng qua địa chỉ duy nhất: `http://localhost:3000`

---

## ⚙️ Cấu hình đã thực hiện

### 1. Backend (server.js)
- ✅ Thêm static file serving cho frontend trong production mode
- ✅ Fallback route để serve `index.html` cho tất cả non-API requests
- ✅ Frontend build files sẽ được serve từ `/client/dist`

### 2. Frontend (vite.config.ts)
- ✅ Chỉ dùng proxy khi development mode
- ✅ Production build sẽ không cần proxy
- ✅ Build output cấu hình đúng

### 3. Package Scripts
- ✅ Thêm script `serve` cho production mode
- ✅ Giữ script `dev` cho development mode

---

## 🚀 Các cách chạy

### Option 1: Development Mode (2 ports)
```bash
# Backend port 3000, Frontend port 5173
npm run dev
```
- Backend API: http://localhost:3000
- Frontend Web: http://localhost:5173
- Frontend sẽ proxy API calls đến backend

### Option 2: Production Mode (1 port - KHUYẾN NGHỊ)
```bash
# Build frontend trước
npm run build

# Chạy production server (cả backend và frontend trên port 3000)
npm start
```
- **Truy cập ứng dụng**: http://localhost:3000
- Backend API và Frontend Web cùng port 3000
- Static files được serve trực tiếp từ backend

### Option 3: Production Mode (dùng script serve)
```bash
# Build frontend
npm run build

# Chạy với script serve
npm run serve
```

---

## 📁 Cấu trúc file serving

### Production Mode Structure:
```
http://localhost:3000/
├── /api/*           → Backend API routes
├── /uploads/*       → Static upload files  
├── /favicon.ico     → Favicon handler
└── /*              → Frontend static files (index.html)
```

### Development Mode Structure:
```
Frontend: http://localhost:5173/
├── /*              → React app (Vite dev server)
└── /api/*          → Proxy đến http://localhost:3000/api/*

Backend: http://localhost:3000/
├── /api/*          → Backend API routes
├── /uploads/*       → Static upload files
└── /health         → Health check endpoint
```

---

## 🔧 Cấu hình Environment Variables

Đảm bảo file `.env` có các biến:
```bash
NODE_ENV=production          # Cho production mode
PORT=3000                  # Port chung
CLIENT_URL=http://localhost:3000 # Frontend URL
MONGODB_URI=mongodb://localhost:27017/itcompany
JWT_SECRET=your-super-secret-jwt-key-min32chars-change-this
EMAIL_USER=yourgmail@gmail.com
EMAIL_PASS=your-app-password-here
```

---

## 🌐 Truy cập ứng dụng

### Development Mode:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000/api
- **Health Check**: http://localhost:3000/health

### Production Mode (KHUYẾN NGHỊ):
- **Ứng dụng duy nhất**: http://localhost:3000
- **Backend API**: http://localhost:3000/api
- **Frontend**: http://localhost:3000 (static files)
- **Health Check**: http://localhost:3000/health

---

## 📋 Các bước thực hiện

### 1. Chuẩn bị
```bash
# Cài đặt dependencies
npm install
cd client && npm install && cd ..

# Cấu hình environment
cp .env.example .env
# Chỉnh sửa các giá trị trong .env
```

### 2. Chạy development (nếu cần test)
```bash
npm run dev
```

### 3. Build và chạy production
```bash
# Build frontend
npm run build

# Chạy production server
npm start
```

### 4. Kiểm tra
Mở browser và truy cập: http://localhost:3000

---

## 🎯 Lợi ích của setup này

1. **Đơn giản deployment**: Chỉ cần một port và một process
2. **Production ready**: Tương thích với deployment environments
3. **No CORS issues**: Frontend và backend cùng origin
4. **SEO friendly**: Static serving tốt cho search engines
5. **Resource optimization**: Frontend build được tối ưu

---

## 🔍 Kiểm tra hoạt động

### Test Backend API:
```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/docs
```

### Test Frontend:
```bash
# Mở browser
http://localhost:3000

# Kiểm tra các trang:
http://localhost:3000/login
http://localhost:3000/register
http://localhost:3000/dashboard (sau khi login)
```

### Test Static Files:
```bash
# Kiểm tra frontend assets được serve
curl -I http://localhost:3000/
curl -I http://localhost:3000/assets/
```

---

## ⚠️ Lưu ý quan trọng

1. **MongoDB**: Cần MongoDB đang chạy trước khi start server
2. **Build**: Luôn build frontend trước khi chạy production mode
3. **Environment**: Đảm bảo `NODE_ENV=production` khi chạy production
4. **Port**: Đảm bảo port 3000 không bị占用
5. **Cache**: Xóa browser cache khi thay đổi cấu hình

---

## 🚀 Deployment

### Docker Production:
```dockerfile
# Multi-stage build
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:18-alpine
WORKDIR /app
COPY --from=builder /app/client/dist ./client/dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/server.js ./

EXPOSE 3000
CMD ["npm", "start"]
```

### Traditional Deployment:
```bash
# Build frontend
npm run build

# Set environment
export NODE_ENV=production
export PORT=3000

# Start server
npm start
```

Bây giờ dự án có thể chạy trên cùng port 3000 với cả backend và frontend!
