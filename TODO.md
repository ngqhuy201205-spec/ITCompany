nhf# TODO: Complete IT Company Management API (RESTful)

## Phase 1: Infrastructure ✅ [IN PROGRESS]
- [x] Create config/db.js with MongoDB connection
- [x] Update server.js: DB connect, mount routes/middlewares/sockets, CORS


## Phase 2: Complete Models ✅
- [x] models/group.model.js
- [x] models/message.model.js
- [x] models/notification.model.js
- [ ] models/document.model.js
- [x] models/comment.model.js
- [x] models/reaction.model.js

## Phase 3: Services (CRUD + populate) [IN PROGRESS]
- [x] services/post.service.js
- [ ] services/group.service.js
- [ ] services/message.service.js
- [ ] services/notification.service.js
- [ ] services/document.service.js
- [ ] services/comment.service.js
- [ ] services/reaction.service.js

## Phase 4: Controllers (RESTful handlers)
- [ ] controllers/post.controller.js
- [ ] controllers/group.controller.js
- [ ] controllers/message.controller.js
- [ ] controllers/notification.controller.js
- [ ] controllers/document.controller.js
- [ ] controllers/comment.controller.js
- [ ] controllers/reaction.controller.js

## Phase 5: Routes & Middlewares
- [ ] Verify/update all routes/*.route.js (RESTful: /api/resources/:id)
- [ ] middlewares/auth.middleware.js integration
- [ ] middlewares/role.middleware.js

## Phase 6: Sockets
- [ ] Integrate sockets/chat.socket.js for realtime

## Phase 7: Test
- [ ] npm install deps
- [ ] Create .env.example
- [ ] Test endpoints

**RESTful Principles Applied**: GET/POST/PUT/DELETE, /api/v1/resources, status codes, pagination, populate relations.

