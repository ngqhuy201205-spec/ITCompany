import { Type } from "@google/genai";

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'employee' | 'locked';
  department: string;
  avatar?: string;
  phone?: string;
  position?: string;
  bio?: string;
  status: 'online' | 'offline';
}

export interface Post {
  id: number;
  userId: number;
  userName: string;
  userAvatar?: string;
  content: string;
  category?: string;
  image?: string;
  file?: string;
  fileName?: string;
  createdAt: string;
  isPinned: boolean;
  likesCount: number;
  commentsCount: number;
  isLiked?: boolean;
  groupId?: number;
  sharedPostId?: number;
  sharedContent?: string;
  sharedImage?: string;
  sharedFileName?: string;
  sharedUserName?: string;
  sharedUserAvatar?: string;
}

export interface Comment {
  id: number;
  postId: number;
  userId: number;
  userName: string;
  userAvatar?: string;
  content: string;
  createdAt: string;
  parentId?: number;
  replies?: Comment[];
}

export interface Group {
  id: number;
  name: string;
  description: string;
  createdBy: number;
  createdAt: string;
  memberCount: number;
  isMember?: boolean;
}

export interface Message {
  id: number;
  senderId: number;
  receiverId?: number;
  groupId?: number;
  content: string;
  file?: string;
  fileName?: string;
  createdAt: string;
  senderName: string;
  senderAvatar?: string;
}

export interface Notification {
  id: number;
  userId: number;
  type: 'like' | 'comment' | 'post' | 'message' | 'document' | 'group' | 'mention' | 'event' | 'moderation' | 'report';
  content: string;
  relatedId?: number;
  isRead: boolean;
  createdAt: string;
}

export interface Document {
  id: number;
  name: string;
  type: string;
  size: number;
  url: string;
  uploadedBy: number;
  userName: string;
  createdAt: string;
  groupId?: number;
}

export interface Event {
  id: number;
  title: string;
  description: string;
  location: string;
  startTime: string;
  endTime?: string;
  createdBy: number;
  creatorName?: string;
  category?: string;
  createdAt: string;
  participantCount: number;
  userStatus?: 'going' | 'maybe' | 'declined' | 'invited';
}

export interface EventParticipant {
  id: number;
  name: string;
  avatar?: string;
  status: 'going' | 'maybe' | 'declined' | 'invited';
  registeredAt: string;
}
