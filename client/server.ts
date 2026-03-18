import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import multer from "multer";
import { createServer as createViteServer } from "vite";

const db = new Database("intranet.db");

// Initialize Database
const postsInfo = db.prepare("PRAGMA table_info(posts)").all() as any[];
const hasSharedPostId = postsInfo.some(col => col.name === 'sharedPostId');
const hasGroupId = postsInfo.some(col => col.name === 'groupId');
const hasCategory = postsInfo.some(col => col.name === 'category');
const hasFileName = postsInfo.some(col => col.name === 'fileName');
const hasIsPinned = postsInfo.some(col => col.name === 'isPinned');
const hasStatus = postsInfo.some(col => col.name === 'status');

if (postsInfo.length > 0) {
  if (!hasSharedPostId) {
    try {
      db.exec("ALTER TABLE posts ADD COLUMN sharedPostId INTEGER REFERENCES posts(id)");
    } catch (e) {
      console.error("Migration failed (sharedPostId):", e);
    }
  }
  if (!hasGroupId) {
    try {
      db.exec("ALTER TABLE posts ADD COLUMN groupId INTEGER REFERENCES groups(id)");
    } catch (e) {
      console.error("Migration failed (groupId):", e);
    }
  }
  if (!hasCategory) {
    try {
      db.exec("ALTER TABLE posts ADD COLUMN category TEXT");
    } catch (e) {
      console.error("Migration failed (category):", e);
    }
  }
  if (!hasFileName) {
    try {
      db.exec("ALTER TABLE posts ADD COLUMN fileName TEXT");
    } catch (e) {
      console.error("Migration failed (fileName):", e);
    }
  }
  if (!hasIsPinned) {
    try {
      db.exec("ALTER TABLE posts ADD COLUMN isPinned INTEGER DEFAULT 0");
      db.exec("UPDATE posts SET isPinned = 0 WHERE isPinned IS NULL");
    } catch (e) {
      console.error("Migration failed (isPinned):", e);
    }
  }
  if (!hasStatus) {
    try {
      db.exec("ALTER TABLE posts ADD COLUMN status TEXT DEFAULT 'approved'");
      db.exec("UPDATE posts SET status = 'approved' WHERE status IS NULL");
    } catch (e) {
      console.error("Migration failed (status):", e);
    }
  }
}

db.exec(`
  CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL
  );

  INSERT OR IGNORE INTO departments (name) VALUES 
    ('Phòng IT'),
    ('Phòng Nhân sự (HR)'),
    ('Phòng Marketing'),
    ('Phòng Kế toán'),
    ('Phòng Kinh doanh (Sales)');

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'employee',
    department TEXT,
    avatar TEXT,
    phone TEXT,
    position TEXT,
    bio TEXT,
    status TEXT DEFAULT 'offline'
  );

  CREATE TABLE IF NOT EXISTS groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    createdBy INTEGER,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(createdBy) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS group_members (
    groupId INTEGER,
    userId INTEGER,
    role TEXT DEFAULT 'member',
    PRIMARY KEY(groupId, userId),
    FOREIGN KEY(groupId) REFERENCES groups(id),
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    content TEXT,
    image TEXT,
    file TEXT,
    fileName TEXT,
    category TEXT,
    isPinned INTEGER DEFAULT 0,
    groupId INTEGER,
    sharedPostId INTEGER,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id),
    FOREIGN KEY(groupId) REFERENCES groups(id),
    FOREIGN KEY(sharedPostId) REFERENCES posts(id)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    postId INTEGER,
    userId INTEGER,
    content TEXT,
    parentId INTEGER,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(postId) REFERENCES posts(id),
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS likes (
    postId INTEGER,
    userId INTEGER,
    PRIMARY KEY(postId, userId),
    FOREIGN KEY(postId) REFERENCES posts(id),
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    senderId INTEGER,
    receiverId INTEGER,
    groupId INTEGER,
    content TEXT,
    file TEXT,
    fileName TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(senderId) REFERENCES users(id),
    FOREIGN KEY(receiverId) REFERENCES users(id),
    FOREIGN KEY(groupId) REFERENCES groups(id)
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    location TEXT,
    startTime DATETIME NOT NULL,
    endTime DATETIME,
    createdBy INTEGER,
    category TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(createdBy) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS event_participants (
    eventId INTEGER,
    userId INTEGER,
    status TEXT DEFAULT 'going',
    registeredAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(eventId, userId),
    FOREIGN KEY(eventId) REFERENCES events(id),
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    postId INTEGER,
    userId INTEGER,
    reason TEXT,
    status TEXT DEFAULT 'pending',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(postId) REFERENCES posts(id),
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    type TEXT,
    content TEXT,
    relatedId INTEGER,
    isRead INTEGER DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    type TEXT,
    size INTEGER,
    url TEXT,
    uploadedBy INTEGER,
    groupId INTEGER,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(uploadedBy) REFERENCES users(id),
    FOREIGN KEY(groupId) REFERENCES groups(id)
  );
`);

// Seed Admin if not exists
const adminExists = db.prepare("SELECT id FROM users WHERE email = ?").get("admin@company.com");
if (!adminExists) {
  db.prepare("INSERT INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)")
    .run("System Admin", "admin@company.com", "admin123", "admin", "IT");
}

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" }
});

const SENSITIVE_KEYWORDS = ["badword1", "badword2", "spam", "scam", "toxic"];

const containsSensitiveKeywords = (text: string) => {
  if (!text) return false;
  const lowerText = text.toLowerCase();
  return SENSITIVE_KEYWORDS.some(keyword => lowerText.includes(keyword));
};

const createNotification = (userId: number, type: string, content: string, relatedId?: number) => {
  const result = db.prepare("INSERT INTO notifications (userId, type, content, relatedId) VALUES (?, ?, ?, ?)")
    .run(userId, type, content, relatedId || null);
  
  const notification = {
    id: result.lastInsertRowid,
    userId,
    type,
    content,
    relatedId,
    isRead: 0,
    createdAt: new Date().toISOString()
  };
  
  io.to(`user_${userId}`).emit("notification", notification);
  return notification;
};

app.use(express.json());
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
app.use("/uploads", express.static(uploadDir));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});
const upload = multer({ storage });

// --- API Routes ---

// Auth
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ? AND password = ?").get(email, password);
  if (user) {
    if (user.role === 'locked') {
      return res.status(403).json({ error: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên." });
    }
    db.prepare("UPDATE users SET status = 'online' WHERE id = ?").run(user.id);
    res.json(user);
  } else {
    res.status(401).json({ error: "Email hoặc mật khẩu không chính xác" });
  }
});

app.post("/api/logout", (req, res) => {
  const { userId } = req.body;
  db.prepare("UPDATE users SET status = 'offline' WHERE id = ?").run(userId);
  res.json({ success: true });
});

// Users
app.get("/api/users", (req, res) => {
  const users = db.prepare("SELECT id, name, email, role, department, avatar, phone, position, bio, status FROM users").all();
  res.json(users);
});

app.get("/api/users/:id", (req, res) => {
  const user = db.prepare("SELECT id, name, email, role, department, avatar, phone, position, bio, status FROM users WHERE id = ?").get(req.params.id);
  if (user) {
    res.json(user);
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

app.post("/api/users", (req, res) => {
  const { name, email, password, role, department, position } = req.body;
  try {
    const result = db.prepare("INSERT INTO users (name, email, password, role, department, position) VALUES (?, ?, ?, ?, ?, ?)")
      .run(name, email, password, role, department, position || null);
    res.json({ id: result.lastInsertRowid });
  } catch (e) {
    res.status(400).json({ error: "Email already exists" });
  }
});

app.put("/api/users/:id", upload.single("avatar"), (req, res) => {
  const { id } = req.params;
  const { name, phone, position, bio } = req.body;
  const avatar = req.file ? `/uploads/${req.file.filename}` : undefined;

  if (avatar) {
    db.prepare("UPDATE users SET name = ?, phone = ?, position = ?, bio = ?, avatar = ? WHERE id = ?")
      .run(name, phone, position, bio, avatar, id);
  } else {
    db.prepare("UPDATE users SET name = ?, phone = ?, position = ?, bio = ? WHERE id = ?")
      .run(name, phone, position, bio, id);
  }
  const updatedUser = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  res.json(updatedUser);
});

// Posts
app.get("/api/posts", (req, res) => {
  const userId = req.query.userId;
  const groupId = req.query.groupId;
  
  let query = `
    SELECT p.*, u.name as userName, u.avatar as userAvatar,
    (SELECT COUNT(*) FROM likes WHERE postId = p.id) as likesCount,
    (SELECT COUNT(*) FROM comments WHERE postId = p.id) as commentsCount,
    (SELECT COUNT(*) FROM likes WHERE postId = p.id AND userId = ?) as isLiked,
    sp.content as sharedContent, sp.image as sharedImage, sp.fileName as sharedFileName,
    su.name as sharedUserName, su.avatar as sharedUserAvatar
    FROM posts p
    JOIN users u ON p.userId = u.id
    LEFT JOIN posts sp ON p.sharedPostId = sp.id
    LEFT JOIN users su ON sp.userId = su.id
  `;
  
  const params: any[] = [userId];
  
  if (groupId) {
    // Check if user is member of the group
    const isMember = db.prepare("SELECT 1 FROM group_members WHERE groupId = ? AND userId = ?").get(groupId, userId);
    if (!isMember) {
      return res.status(403).json({ error: "You are not a member of this group" });
    }
    query += " WHERE p.groupId = ? AND p.status = 'approved'";
    params.push(groupId);
  } else {
    query += " WHERE p.groupId IS NULL AND p.status = 'approved'";
  }
  
  query += " ORDER BY p.isPinned DESC, p.createdAt DESC";
  
  const posts = db.prepare(query).all(...params);
  res.json(posts);
});

app.get("/api/posts/:id", (req, res) => {
  const postId = req.params.id;
  const userId = req.query.userId;

  const post = db.prepare(`
    SELECT p.*, u.name as userName, u.avatar as userAvatar,
    (SELECT COUNT(*) FROM likes WHERE postId = p.id) as likesCount,
    (SELECT COUNT(*) FROM comments WHERE postId = p.id) as commentsCount,
    (SELECT COUNT(*) FROM likes WHERE postId = p.id AND userId = ?) as isLiked,
    sp.content as sharedContent, sp.image as sharedImage, sp.fileName as sharedFileName,
    su.name as sharedUserName, su.avatar as sharedUserAvatar
    FROM posts p
    JOIN users u ON p.userId = u.id
    LEFT JOIN posts sp ON p.sharedPostId = sp.id
    LEFT JOIN users su ON sp.userId = su.id
    WHERE p.id = ?
  `).get(userId, postId);

  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  res.json(post);
});

app.post("/api/posts", upload.fields([{ name: 'image', maxCount: 1 }, { name: 'file', maxCount: 1 }]), (req, res) => {
  try {
    const { userId, content, groupId, category, sharedPostId } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const image = files ? (files['image'] ? `/uploads/${files['image'][0].filename}` : null) : null;
    const file = files ? (files['file'] ? `/uploads/${files['file'][0].filename}` : null) : null;
    const fileName = files ? (files['file'] ? files['file'][0].originalname : null) : null;

    const status = containsSensitiveKeywords(content) ? 'pending' : 'approved';

    const result = db.prepare("INSERT INTO posts (userId, content, image, file, fileName, groupId, category, sharedPostId, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(userId, content, image, file, fileName, groupId || null, category || null, sharedPostId || null, status);
    
    const postId = result.lastInsertRowid;
    const author = db.prepare("SELECT name FROM users WHERE id = ?").get(userId);

    if (status === 'pending') {
      // Notify admins about pending post
      const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all();
      admins.forEach((admin: any) => {
        createNotification(admin.id, 'moderation', `Có một bài viết mới cần duyệt từ ${author.name}`, Number(postId));
      });
      return res.json({ id: postId, status: 'pending', message: "Bài viết của bạn đang chờ duyệt do chứa từ khóa nhạy cảm." });
    }

    // Mention detection
    const mentions = content.match(/@(\w+)/g);
    if (mentions) {
      mentions.forEach((mention: string) => {
        const name = mention.substring(1);
        const mentionedUser = db.prepare("SELECT id FROM users WHERE name LIKE ?").get(`${name}%`);
        if (mentionedUser && mentionedUser.id !== userId) {
          createNotification(mentionedUser.id, 'mention', `${author.name} đã nhắc đến bạn trong một bài viết`, Number(postId));
        }
      });
    }

    if (groupId) {
      const members = db.prepare("SELECT userId FROM group_members WHERE groupId = ? AND userId != ?").all(groupId, userId);
      const group = db.prepare("SELECT name FROM groups WHERE id = ?").get(groupId);
      members.forEach((m: any) => {
        createNotification(m.userId, 'post', `${author.name} đã đăng bài viết mới trong nhóm ${group.name}`, Number(postId));
      });
    } else {
      const users = db.prepare("SELECT id FROM users WHERE id != ?").all(userId);
      users.forEach((u: any) => {
        createNotification(u.id, 'post', `${author.name} đã đăng một bài viết mới`, Number(postId));
      });
    }

    res.json({ id: postId });
  } catch (error: any) {
    console.error("Error creating post:", error);
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/posts/:id", (req, res) => {
  const postId = req.params.id;
  db.prepare("DELETE FROM likes WHERE postId = ?").run(postId);
  db.prepare("DELETE FROM comments WHERE postId = ?").run(postId);
  db.prepare("DELETE FROM posts WHERE id = ?").run(postId);
  res.json({ success: true });
});

app.put("/api/posts/:id", (req, res) => {
  const { content, category, removeImage } = req.body;
  if (removeImage) {
    db.prepare("UPDATE posts SET content = ?, category = ?, image = NULL WHERE id = ?").run(content, category || 'Khác', req.params.id);
  } else {
    db.prepare("UPDATE posts SET content = ?, category = ? WHERE id = ?").run(content, category || 'Khác', req.params.id);
  }
  res.json({ success: true });
});

app.post("/api/posts/:id/pin", (req, res) => {
  const { isPinned, userId } = req.body;
  
  // Verify admin role
  const user = db.prepare("SELECT role FROM users WHERE id = ?").get(userId);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: "Only admins can pin posts" });
  }

  db.prepare("UPDATE posts SET isPinned = ? WHERE id = ?").run(isPinned ? 1 : 0, req.params.id);
  res.json({ success: true });
});

// Likes & Comments
app.post("/api/posts/:id/like", (req, res) => {
  const { userId } = req.body;
  const postId = req.params.id;
  const exists = db.prepare("SELECT * FROM likes WHERE postId = ? AND userId = ?").get(postId, userId);
  if (exists) {
    db.prepare("DELETE FROM likes WHERE postId = ? AND userId = ?").run(postId, userId);
  } else {
    db.prepare("INSERT INTO likes (postId, userId) VALUES (?, ?)").run(postId, userId);
    // Notify
    const post = db.prepare("SELECT userId FROM posts WHERE id = ?").get(postId);
    const liker = db.prepare("SELECT name FROM users WHERE id = ?").get(userId);
    if (post && post.userId !== userId) {
      createNotification(post.userId, 'like', `${liker.name} đã thích bài viết của bạn`, Number(postId));
    }
  }
  res.json({ success: true });
});

app.get("/api/posts/:id/comments", (req, res) => {
  const comments = db.prepare(`
    SELECT c.*, u.name as userName, u.avatar as userAvatar
    FROM comments c
    JOIN users u ON c.userId = u.id
    WHERE c.postId = ?
    ORDER BY c.createdAt ASC
  `).all(req.params.id);
  res.json(comments);
});

app.post("/api/posts/:id/comments", (req, res) => {
  const { userId, content, parentId } = req.body;
  const postId = req.params.id;

  if (containsSensitiveKeywords(content)) {
    return res.status(400).json({ error: "Bình luận của bạn chứa từ khóa không phù hợp." });
  }

  db.prepare("INSERT INTO comments (postId, userId, content, parentId) VALUES (?, ?, ?, ?)")
    .run(postId, userId, content, parentId || null);
  
  const post = db.prepare("SELECT userId FROM posts WHERE id = ?").get(postId);
  const commenter = db.prepare("SELECT name FROM users WHERE id = ?").get(userId);

  // Mention detection in comments
  const mentions = content.match(/@(\w+)/g);
  if (mentions) {
    mentions.forEach((mention: string) => {
      const name = mention.substring(1);
      const mentionedUser = db.prepare("SELECT id FROM users WHERE name LIKE ?").get(`${name}%`);
      if (mentionedUser && mentionedUser.id !== userId) {
        createNotification(mentionedUser.id, 'mention', `${commenter.name} đã nhắc đến bạn trong một bình luận`, Number(postId));
      }
    });
  }

  if (post && post.userId !== userId) {
    createNotification(post.userId, 'comment', `${commenter.name} đã bình luận bài viết của bạn`, Number(postId));
  }
  res.json({ success: true });
});

// Departments
app.get("/api/departments", (req, res) => {
  const depts = db.prepare("SELECT * FROM departments").all();
  res.json(depts);
});

app.post("/api/departments", (req, res) => {
  const { name } = req.body;
  try {
    const result = db.prepare("INSERT INTO departments (name) VALUES (?)").run(name);
    res.json({ id: result.lastInsertRowid });
  } catch (e) {
    res.status(400).json({ error: "Department already exists" });
  }
});

app.delete("/api/departments/:id", (req, res) => {
  db.prepare("DELETE FROM departments WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

app.get("/api/departments/:name/users", (req, res) => {
  const users = db.prepare("SELECT id, name, email, avatar, position, department FROM users WHERE department = ?").all(req.params.name);
  res.json(users);
});

app.post("/api/users/:id/transfer", (req, res) => {
  const { department } = req.body;
  db.prepare("UPDATE users SET department = ? WHERE id = ?").run(department, req.params.id);
  res.json({ success: true });
});

// Groups
app.get("/api/groups", (req, res) => {
  const userId = req.query.userId;
  const groups = db.prepare(`
    SELECT g.*, 
    (SELECT COUNT(*) FROM group_members WHERE groupId = g.id) as memberCount,
    (SELECT COUNT(*) FROM group_members WHERE groupId = g.id AND userId = ?) as isMember
    FROM groups g
  `).all(userId);
  res.json(groups);
});

app.post("/api/groups", (req, res) => {
  const { name, description, userId } = req.body;
  const result = db.prepare("INSERT INTO groups (name, description, createdBy) VALUES (?, ?, ?)")
    .run(name, description, userId);
  db.prepare("INSERT INTO group_members (groupId, userId, role) VALUES (?, ?, ?)")
    .run(result.lastInsertRowid, userId, 'manager');
  res.json({ id: result.lastInsertRowid });
});

app.post("/api/groups/:id/join", (req, res) => {
  const { userId } = req.body;
  try {
    db.prepare("INSERT INTO group_members (groupId, userId) VALUES (?, ?)").run(req.params.id, userId);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: "Already a member" });
  }
});

app.get("/api/groups/:id/members", (req, res) => {
  const members = db.prepare(`
    SELECT u.id, u.name, u.email, u.avatar, u.position, gm.role
    FROM group_members gm
    JOIN users u ON gm.userId = u.id
    WHERE gm.groupId = ?
  `).all(req.params.id);
  res.json(members);
});

app.post("/api/groups/:id/members", (req, res) => {
  const { userId, role, adminId } = req.body;
  const groupId = req.params.id;
  
  // Check if requester is manager or admin
  const requester = db.prepare("SELECT role FROM users WHERE id = ?").get(adminId);
  const groupManager = db.prepare("SELECT role FROM group_members WHERE groupId = ? AND userId = ?").get(groupId, adminId);
  
  if (requester?.role === 'admin' || groupManager?.role === 'manager') {
    try {
      db.prepare("INSERT INTO group_members (groupId, userId, role) VALUES (?, ?, ?)")
        .run(groupId, userId, role || 'member');
      
      const group = db.prepare("SELECT name FROM groups WHERE id = ?").get(groupId) as any;
      if (group) {
        createNotification(userId, 'group', `Bạn đã được thêm vào nhóm ${group.name}`, Number(groupId));
      }

      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ error: "User already in group" });
    }
  } else {
    res.status(403).json({ error: "Permission denied" });
  }
});

app.patch("/api/groups/:id/members/:userId", (req, res) => {
  const { role, adminId } = req.body;
  const { id: groupId, userId } = req.params;

  const requester = db.prepare("SELECT role FROM users WHERE id = ?").get(adminId);
  const groupManager = db.prepare("SELECT role FROM group_members WHERE groupId = ? AND userId = ?").get(groupId, adminId);

  if (requester?.role === 'admin' || groupManager?.role === 'manager') {
    db.prepare("UPDATE group_members SET role = ? WHERE groupId = ? AND userId = ?")
      .run(role, groupId, userId);
    res.json({ success: true });
  } else {
    res.status(403).json({ error: "Permission denied" });
  }
});

app.delete("/api/groups/:id/members/:userId", (req, res) => {
  const { adminId } = req.body;
  const { id: groupId, userId } = req.params;

  const requester = db.prepare("SELECT role FROM users WHERE id = ?").get(adminId);
  const groupManager = db.prepare("SELECT role FROM group_members WHERE groupId = ? AND userId = ?").get(groupId, adminId);

  if (requester?.role === 'admin' || groupManager?.role === 'manager' || adminId === userId) {
    db.prepare("DELETE FROM group_members WHERE groupId = ? AND userId = ?")
      .run(groupId, userId);
    res.json({ success: true });
  } else {
    res.status(403).json({ error: "Permission denied" });
  }
});

app.delete("/api/groups/:id", (req, res) => {
  db.prepare("DELETE FROM group_members WHERE groupId = ?").run(req.params.id);
  db.prepare("DELETE FROM posts WHERE groupId = ?").run(req.params.id);
  db.prepare("DELETE FROM groups WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

// Events
app.get("/api/events", (req, res) => {
  const userId = req.query.userId;
  const events = db.prepare(`
    SELECT e.*, u.name as creatorName,
    (SELECT COUNT(*) FROM event_participants WHERE eventId = e.id) as participantCount,
    (SELECT status FROM event_participants WHERE eventId = e.id AND userId = ?) as userStatus
    FROM events e
    JOIN users u ON e.createdBy = u.id
    ORDER BY e.startTime ASC
  `).all(userId);
  res.json(events);
});

app.post("/api/events", (req, res) => {
  const { title, description, location, startTime, endTime, category, userId, invitedUserIds } = req.body;
  const result = db.prepare(`
    INSERT INTO events (title, description, location, startTime, endTime, category, createdBy)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(title, description, location, startTime, endTime, category, userId);
  
  const eventId = result.lastInsertRowid;
  const creator = db.prepare("SELECT name FROM users WHERE id = ?").get(userId);
  
  // Handle invitations
  if (invitedUserIds && Array.isArray(invitedUserIds)) {
    const inviteStmt = db.prepare("INSERT INTO event_participants (eventId, userId, status) VALUES (?, ?, ?)");
    invitedUserIds.forEach((id: number) => {
      inviteStmt.run(eventId, id, 'invited');
      createNotification(id, 'event', `${creator.name} đã mời bạn tham gia: ${title}`, Number(eventId));
    });
  } else {
    // Notify all users about new public event if no specific invites
    const users = db.prepare("SELECT id FROM users WHERE id != ?").all(userId);
    users.forEach((u: any) => {
      createNotification(u.id, 'event', `${creator.name} đã tạo một sự kiện mới: ${title}`, Number(eventId));
    });
  }

  res.json({ id: eventId });
});

app.post("/api/events/:id/join", (req, res) => {
  const { userId, status } = req.body;
  try {
    db.prepare("INSERT INTO event_participants (eventId, userId, status) VALUES (?, ?, ?)")
      .run(req.params.id, userId, status || 'going');
    res.json({ success: true });
  } catch (e) {
    db.prepare("UPDATE event_participants SET status = ? WHERE eventId = ? AND userId = ?")
      .run(status || 'going', req.params.id, userId);
    res.json({ success: true });
  }
});

app.post("/api/events/:id/leave", (req, res) => {
  const { userId } = req.body;
  db.prepare("DELETE FROM event_participants WHERE eventId = ? AND userId = ?")
    .run(req.params.id, userId);
  res.json({ success: true });
});

app.get("/api/events/:id/participants", (req, res) => {
  const participants = db.prepare(`
    SELECT u.id, u.name, u.avatar, ep.status, ep.registeredAt
    FROM event_participants ep
    JOIN users u ON ep.userId = u.id
    WHERE ep.eventId = ?
  `).all(req.params.id);
  res.json(participants);
});

app.delete("/api/events/:id", (req, res) => {
  const { userId } = req.body;
  const event = db.prepare("SELECT createdBy FROM events WHERE id = ?").get(req.params.id);
  const user = db.prepare("SELECT role FROM users WHERE id = ?").get(userId);

  if (event?.createdBy === userId || user?.role === 'admin') {
    db.prepare("DELETE FROM event_participants WHERE eventId = ?").run(req.params.id);
    db.prepare("DELETE FROM events WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } else {
    res.status(403).json({ error: "Permission denied" });
  }
});

// Messages
app.get("/api/messages", (req, res) => {
  const { userId, otherId, groupId } = req.query;
  let query = `
    SELECT m.*, u.name as senderName, u.avatar as senderAvatar
    FROM messages m
    JOIN users u ON m.senderId = u.id
  `;
  const params: any[] = [];
  if (groupId) {
    query += " WHERE m.groupId = ?";
    params.push(groupId);
  } else {
    query += " WHERE (m.senderId = ? AND m.receiverId = ?) OR (m.senderId = ? AND m.receiverId = ?)";
    params.push(userId, otherId, otherId, userId);
  }
  query += " ORDER BY m.createdAt ASC";
  const messages = db.prepare(query).all(...params);
  res.json(messages);
});

// Documents
app.get("/api/documents", (req, res) => {
  const { groupId } = req.query;
  let query = `
    SELECT d.*, u.name as userName
    FROM documents d
    JOIN users u ON d.uploadedBy = u.id
  `;
  const params: any[] = [];
  if (groupId) {
    query += " WHERE d.groupId = ?";
    params.push(groupId);
  }
  query += " ORDER BY d.createdAt DESC";
  const docs = db.prepare(query).all(...params);
  res.json(docs);
});

app.delete("/api/documents/:id", (req, res) => {
  const { id } = req.params;
  const { userId } = req.body;
  
  const doc = db.prepare("SELECT * FROM documents WHERE id = ?").get(id);
  const user = db.prepare("SELECT role FROM users WHERE id = ?").get(userId);
  
  if (user.role === 'admin' || user.role === 'manager' || doc.uploadedBy === userId) {
    db.prepare("DELETE FROM documents WHERE id = ?").run(id);
    res.json({ success: true });
  } else {
    res.status(403).json({ error: "Bạn không có quyền xóa tài liệu này" });
  }
});

app.post("/api/documents", upload.single("file"), (req, res) => {
  const { userId, groupId } = req.body;
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  
  const result = db.prepare("INSERT INTO documents (name, type, size, url, uploadedBy, groupId) VALUES (?, ?, ?, ?, ?, ?)")
    .run(req.file.originalname, req.file.mimetype, req.file.size, `/uploads/${req.file.filename}`, userId, groupId || null);
  
  const docId = result.lastInsertRowid;
  const uploader = db.prepare("SELECT name FROM users WHERE id = ?").get(userId);

  if (groupId) {
    const members = db.prepare("SELECT userId FROM group_members WHERE groupId = ? AND userId != ?").all(groupId, userId);
    const group = db.prepare("SELECT name FROM groups WHERE id = ?").get(groupId);
    members.forEach((m: any) => {
      createNotification(m.userId, 'document', `${uploader.name} đã chia sẻ tài liệu mới trong nhóm ${group.name}`, Number(docId));
    });
  } else {
    const users = db.prepare("SELECT id FROM users WHERE id != ?").all(userId);
    users.forEach((u: any) => {
      createNotification(u.id, 'document', `${uploader.name} đã chia sẻ một tài liệu mới`, Number(docId));
    });
  }

  res.json({ id: docId });
});

app.post("/api/chat/upload", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  res.json({ 
    url: `/uploads/${req.file.filename}`, 
    name: req.file.originalname,
    type: req.file.mimetype 
  });
});

// Notifications
app.get("/api/notifications/:userId", (req, res) => {
  const notifications = db.prepare("SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT 20")
    .all(req.params.userId);
  res.json(notifications);
});

app.post("/api/notifications/read-all", (req, res) => {
  const { userId } = req.body;
  db.prepare("UPDATE notifications SET isRead = 1 WHERE userId = ?").run(userId);
  res.json({ success: true });
});

app.post("/api/notifications/:id/read", (req, res) => {
  db.prepare("UPDATE notifications SET isRead = 1 WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

// Search
app.get("/api/search/users", (req, res) => {
  const q = req.query.q as string;
  const users = db.prepare("SELECT id, name, avatar, position, department FROM users WHERE name LIKE ? OR position LIKE ? OR department LIKE ? LIMIT 10")
    .all(`%${q}%`, `%${q}%`, `%${q}%`);
  res.json(users);
});

// Reporting & Moderation
app.post("/api/reports", (req, res) => {
  const { postId, userId, reason } = req.body;
  db.prepare("INSERT INTO reports (postId, userId, reason) VALUES (?, ?, ?)")
    .run(postId, userId, reason);
  
  // Notify admins
  const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all();
  const reporter = db.prepare("SELECT name FROM users WHERE id = ?").get(userId);
  admins.forEach((admin: any) => {
    createNotification(admin.id, 'report', `${reporter.name} đã báo cáo một bài viết`, postId);
  });

  res.json({ success: true });
});

app.get("/api/admin/reports", (req, res) => {
  const reports = db.prepare(`
    SELECT r.*, p.content as postContent, p.userId as postAuthorId, 
    u.name as reporterName, au.name as authorName
    FROM reports r
    JOIN posts p ON r.postId = p.id
    JOIN users u ON r.userId = u.id
    JOIN users au ON p.userId = au.id
    WHERE r.status = 'pending'
    ORDER BY r.createdAt DESC
  `).all();
  res.json(reports);
});

app.get("/api/admin/pending-posts", (req, res) => {
  const posts = db.prepare(`
    SELECT p.*, u.name as userName, u.avatar as userAvatar
    FROM posts p
    JOIN users u ON p.userId = u.id
    WHERE p.status = 'pending'
    ORDER BY p.createdAt DESC
  `).all();
  res.json(posts);
});

app.post("/api/admin/posts/:id/moderate", (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // 'approve' or 'delete'
  
  if (action === 'approve') {
    db.prepare("UPDATE posts SET status = 'approved' WHERE id = ?").run(id);
    db.prepare("UPDATE reports SET status = 'resolved' WHERE postId = ?").run(id);
    
    const post = db.prepare("SELECT userId FROM posts WHERE id = ?").get(id);
    createNotification(post.userId, 'moderation', 'Bài viết của bạn đã được duyệt và hiển thị công khai', Number(id));
  } else if (action === 'delete') {
    db.prepare("DELETE FROM posts WHERE id = ?").run(id);
    db.prepare("UPDATE reports SET status = 'resolved' WHERE postId = ?").run(id);
  }
  
  res.json({ success: true });
});

app.post("/api/admin/reports/:id/dismiss", (req, res) => {
  const { id } = req.params;
  db.prepare("UPDATE reports SET status = 'dismissed' WHERE id = ?").run(id);
  res.json({ success: true });
});

app.get("/api/search/posts", (req, res) => {
  const q = req.query.q as string;
  const posts = db.prepare(`
    SELECT p.*, u.name as userName, u.avatar as userAvatar
    FROM posts p
    JOIN users u ON p.userId = u.id
    WHERE p.content LIKE ? OR p.category LIKE ?
    ORDER BY p.createdAt DESC
    LIMIT 20
  `).all(`%${q}%`, `%${q}%`);
  res.json(posts);
});

app.get("/api/search/groups", (req, res) => {
  const q = req.query.q as string;
  const groups = db.prepare("SELECT * FROM groups WHERE name LIKE ? OR description LIKE ? LIMIT 10")
    .all(`%${q}%`, `%${q}%`);
  res.json(groups);
});

app.get("/api/search/documents", (req, res) => {
  const q = req.query.q as string;
  const docs = db.prepare(`
    SELECT d.*, u.name as userName 
    FROM documents d
    JOIN users u ON d.uploadedBy = u.id
    WHERE d.name LIKE ? OR d.type LIKE ? 
    LIMIT 20
  `).all(`%${q}%`, `%${q}%`);
  res.json(docs);
});

// Admin Stats
app.get("/api/admin/stats", (req, res) => {
  const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get().count;
  const postCount = db.prepare("SELECT COUNT(*) as count FROM posts").get().count;
  const commentCount = db.prepare("SELECT COUNT(*) as count FROM comments").get().count;
  const likeCount = db.prepare("SELECT COUNT(*) as count FROM likes").get().count;
  const activeUsers = db.prepare("SELECT COUNT(*) as count FROM users WHERE status = 'online'").get().count;
  
  const interactionCount = likeCount + commentCount;

  const topUsers = db.prepare(`
    SELECT u.name, u.avatar, 
    (SELECT COUNT(*) FROM posts WHERE userId = u.id) + 
    (SELECT COUNT(*) FROM comments WHERE userId = u.id) +
    (SELECT COUNT(*) FROM likes WHERE userId = u.id) as activityCount
    FROM users u
    ORDER BY activityCount DESC
    LIMIT 5
  `).all();

  res.json({ userCount, postCount, commentCount, likeCount, activeUsers, interactionCount, topUsers });
});

// Admin Management
app.delete("/api/admin/users/:id", (req, res) => {
  const { id } = req.params;
  db.prepare("DELETE FROM users WHERE id = ?").run(id);
  res.json({ success: true });
});

app.post("/api/admin/users/:id/toggle-status", (req, res) => {
  const { id } = req.params;
  const user = db.prepare("SELECT role FROM users WHERE id = ?").get(id) as any;
  if (!user) return res.status(404).json({ error: "User not found" });
  
  const newRole = user.role === 'locked' ? 'employee' : 'locked';
  db.prepare("UPDATE users SET role = ? WHERE id = ?").run(newRole, id);
  res.json({ success: true });
});

app.get("/api/admin/posts", (req, res) => {
  const posts = db.prepare(`
    SELECT p.*, u.name as userName
    FROM posts p
    JOIN users u ON p.userId = u.id
    ORDER BY p.createdAt DESC
  `).all();
  res.json(posts);
});

app.delete("/api/admin/posts/:id", (req, res) => {
  const { id } = req.params;
  db.prepare("DELETE FROM posts WHERE id = ?").run(id);
  res.json({ success: true });
});

// --- Socket.io ---
const onlineUsers = new Set<number>();

io.on("connection", (socket) => {
  let currentUserId: number | null = null;

  socket.on("join", (userId) => {
    currentUserId = userId;
    onlineUsers.add(userId);
    socket.join(`user_${userId}`);
    db.prepare("UPDATE users SET status = 'online' WHERE id = ?").run(userId);
    io.emit("userStatusChanged", { userId, status: 'online' });
  });

  socket.on("joinGroup", (groupId) => {
    socket.join(`group_${groupId}`);
  });

  socket.on("sendMessage", (data) => {
    const { senderId, receiverId, groupId, content, file, fileName } = data;
    const result = db.prepare("INSERT INTO messages (senderId, receiverId, groupId, content, file, fileName) VALUES (?, ?, ?, ?, ?, ?)")
      .run(senderId, receiverId || null, groupId || null, content, file || null, fileName || null);
    
    const message = { ...data, id: result.lastInsertRowid, createdAt: new Date().toISOString() };
    const sender = db.prepare("SELECT name FROM users WHERE id = ?").get(senderId);
    
    if (groupId) {
      io.to(`group_${groupId}`).emit("newMessage", message);
      const members = db.prepare("SELECT userId FROM group_members WHERE groupId = ? AND userId != ?").all(groupId, senderId);
      const group = db.prepare("SELECT name FROM groups WHERE id = ?").get(groupId);
      members.forEach((m: any) => {
        createNotification(m.userId, 'message', `${sender.name} đã gửi tin nhắn mới trong nhóm ${group.name}`, Number(groupId));
      });
    } else {
      io.to(`user_${receiverId}`).emit("newMessage", message);
      socket.emit("newMessage", message);
      createNotification(receiverId, 'message', `${sender.name} đã gửi cho bạn một tin nhắn mới`, Number(senderId));
    }
  });

  socket.on("disconnect", () => {
    if (currentUserId) {
      onlineUsers.delete(currentUserId);
      db.prepare("UPDATE users SET status = 'offline' WHERE id = ?").run(currentUserId);
      io.emit("userStatusChanged", { userId: currentUserId, status: 'offline' });
    }
  });
});

// Vite Integration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => res.sendFile(path.join(process.cwd(), "dist/index.html")));
  }

  const PORT = 3000;
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
