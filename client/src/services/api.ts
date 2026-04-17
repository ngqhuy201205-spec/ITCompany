import axios, { AxiosResponse, AxiosError } from 'axios';

// API base configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Create axios instance with default configuration
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Types for API responses
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  code?: string;
  errors?: any[];
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface LoginResponse {
  success: boolean;
  message: string;
  user?: any;
  tokens?: {
    accessToken: string;
    refreshToken: string;
    expiresIn: string;
  };
  requiresTwoFactor?: boolean;
  requiresEmailVerification?: boolean;
  tempToken?: string;
  email?: string;
}

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle common errors
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as any;
    
    // Handle 401 Unauthorized - token refresh
    if (error.response?.status === 401 && !originalRequest?._retry) {
      const refreshToken = localStorage.getItem('refreshToken');
      
      if (refreshToken && !originalRequest.url?.includes('/auth/refresh')) {
        try {
          const response = await authAPI.refreshToken(refreshToken);
          const { accessToken, refreshToken: newRefreshToken } = response.data.tokens;
          
          // Store new tokens
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', newRefreshToken);
          
          // Retry original request with new token
          originalRequest._retry = true;
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return apiClient(originalRequest);
        } catch (refreshError) {
          // Refresh failed, redirect to login
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      } else {
        // No refresh token or refresh failed, redirect to login
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// Authentication API
export const authAPI = {
  register: async (userData: any) => {
    const response = await apiClient.post<ApiResponse>('/auth/register', userData);
    return response.data;
  },

  login: async (credentials: any) => {
    const response = await apiClient.post<LoginResponse>('/auth/login', credentials);
    return response.data;
  },

  googleLogin: async (credential: string) => {
    const response = await apiClient.post<LoginResponse>('/auth/google', { credential });
    return response.data;
  },

  verify2FA: async (data: any) => {
    const response = await apiClient.post<LoginResponse>('/auth/verify-otp', data);
    return response.data;
  },

  refreshToken: async (refreshToken: string) => {
    const response = await apiClient.post<ApiResponse>('/auth/refresh', { refreshToken });
    return response.data;
  },

  logout: async () => {
    const response = await apiClient.post<ApiResponse>('/auth/logout');
    return response.data;
  },

  forgotPassword: async (email: string) => {
    const response = await apiClient.post<ApiResponse>('/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (token: string, newPassword: string) => {
    const response = await apiClient.post<ApiResponse>('/auth/reset-password', { token, newPassword });
    return response.data;
  },

  verifyEmail: async (token: string) => {
    const response = await apiClient.post<ApiResponse>('/auth/verify-email', { token });
    return response.data;
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    const response = await apiClient.post<ApiResponse>('/auth/change-password', { currentPassword, newPassword });
    return response.data;
  },

  getProfile: async () => {
    const response = await apiClient.get<ApiResponse>('/auth/profile');
    return response.data;
  },

  // 2FA endpoints
  setup2FA: async () => {
    const response = await apiClient.post<ApiResponse>('/auth/2fa/setup');
    return response.data;
  },

  enable2FA: async (token: string) => {
    const response = await apiClient.post<ApiResponse>('/auth/2fa/enable', { token });
    return response.data;
  },

  disable2FA: async (password: string, token?: string) => {
    const response = await apiClient.post<ApiResponse>('/auth/2fa/disable', { password, token });
    return response.data;
  },

  generateBackupCodes: async (password: string) => {
    const response = await apiClient.post<ApiResponse>('/auth/2fa/backup-codes', { password });
    return response.data;
  },

  get2FAStatus: async () => {
    const response = await apiClient.get<ApiResponse>('/auth/2fa/status');
    return response.data;
  },
};

// Posts API
export const postsAPI = {
  getAll: async (params?: any) => {
    const response = await apiClient.get<PaginatedResponse<any>>('/posts', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await apiClient.get<ApiResponse>(`/posts/${id}`);
    return response.data;
  },

  create: async (postData: any) => {
    const response = await apiClient.post<ApiResponse>('/posts', postData);
    return response.data;
  },

  update: async (id: string, postData: any) => {
    const response = await apiClient.put<ApiResponse>(`/posts/${id}`, postData);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete<ApiResponse>(`/posts/${id}`);
    return response.data;
  },
};

// Groups API
export const groupsAPI = {
  getAll: async (params?: any) => {
    const response = await apiClient.get<PaginatedResponse<any>>('/groups', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await apiClient.get<ApiResponse>(`/groups/${id}`);
    return response.data;
  },

  create: async (groupData: any) => {
    const response = await apiClient.post<ApiResponse>('/groups', groupData);
    return response.data;
  },

  update: async (id: string, groupData: any) => {
    const response = await apiClient.put<ApiResponse>(`/groups/${id}`, groupData);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete<ApiResponse>(`/groups/${id}`);
    return response.data;
  },

  addMember: async (id: string, userId: string) => {
    const response = await apiClient.post<ApiResponse>(`/groups/${id}/members`, { userId });
    return response.data;
  },

  removeMember: async (id: string, userId: string) => {
    const response = await apiClient.delete<ApiResponse>(`/groups/${id}/members`, { data: { userId } });
    return response.data;
  },

  joinGroup: async (id: string) => {
    const response = await apiClient.post<ApiResponse>(`/groups/${id}/join`);
    return response.data;
  },

  leaveGroup: async (id: string | number) => {
    const response = await apiClient.post<ApiResponse>(`/groups/${id}/leave`);
    return response.data;
  },

  getMembers: async (id: string | number) => {
    const response = await apiClient.get<ApiResponse>(`/groups/${id}/members`);
    return response.data;
  },

  updateMemberRole: async (groupId: string | number, userId: string | number, role: string) => {
    const response = await apiClient.patch<ApiResponse>(`/groups/${groupId}/members/${userId}`, { role });
    return response.data;
  },
};

// Messages API
export const messagesAPI = {
  getAll: async (params?: any) => {
    const response = await apiClient.get<PaginatedResponse<any>>('/messages', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await apiClient.get<ApiResponse>(`/messages/${id}`);
    return response.data;
  },

  create: async (messageData: any) => {
    const response = await apiClient.post<ApiResponse>('/messages', messageData);
    return response.data;
  },

  update: async (id: string, messageData: any) => {
    const response = await apiClient.put<ApiResponse>(`/messages/${id}`, messageData);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete<ApiResponse>(`/messages/${id}`);
    return response.data;
  },

  getConversation: async (userId: string, params?: any) => {
    const response = await apiClient.get<PaginatedResponse<any>>(`/messages/conversation/${userId}`, { params });
    return response.data;
  },

  getGroupMessages: async (groupId: string, params?: any) => {
    const response = await apiClient.get<PaginatedResponse<any>>(`/messages/group/${groupId}`, { params });
    return response.data;
  },

  markAsRead: async (id: string | number) => {
    const response = await apiClient.put<ApiResponse>(`/messages/${id}/read`);
    return response.data;
  },

  uploadFile: async (formData: FormData) => {
    const response = await apiClient.post<ApiResponse>('/chat/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },
};

// Users API
export const usersAPI = {
  getAll: async (params?: any) => {
    const response = await apiClient.get<PaginatedResponse<any>>('/users', { params });
    return response.data;
  },

  getById: async (id: string | number) => {
    const response = await apiClient.get<ApiResponse>(`/users/${id}`);
    return response.data;
  },

  create: async (userData: any) => {
    const response = await apiClient.post<ApiResponse>('/users', userData);
    return response.data;
  },

  getProfile: async () => {
    const response = await apiClient.get<ApiResponse>('/users/profile');
    return response.data;
  },

  updateProfile: async (profileData: any) => {
    const response = await apiClient.put<ApiResponse>('/users/profile', profileData);
    return response.data;
  },

  update: async (id: string, userData: any) => {
    const response = await apiClient.put<ApiResponse>(`/users/${id}`, userData);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete<ApiResponse>(`/users/${id}`);
    return response.data;
  },

  updateStatus: async (status: string) => {
    const response = await apiClient.put<ApiResponse>('/users/status', { status });
    return response.data;
  },

  search: async (query: string, params?: any) => {
    const response = await apiClient.get<PaginatedResponse<any>>('/users/search', { 
      params: { q: query, ...params } 
    });
    return response.data;
  },
};

// Comments API
export const commentsAPI = {
  getAll: async (params?: any) => {
    const response = await apiClient.get<PaginatedResponse<any>>('/comments', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await apiClient.get<ApiResponse>(`/comments/${id}`);
    return response.data;
  },

  create: async (commentData: any) => {
    const response = await apiClient.post<ApiResponse>('/comments', commentData);
    return response.data;
  },

  update: async (id: string, commentData: any) => {
    const response = await apiClient.put<ApiResponse>(`/comments/${id}`, commentData);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete<ApiResponse>(`/comments/${id}`);
    return response.data;
  },
};

// Notifications API
export const notificationsAPI = {
  getAll: async (params?: any) => {
    const response = await apiClient.get<PaginatedResponse<any>>('/notifications', { params });
    return response.data;
  },

  create: async (notificationData: any) => {
    const response = await apiClient.post<ApiResponse>('/notifications', notificationData);
    return response.data;
  },

  markAsRead: async (id: string | number) => {
    const response = await apiClient.put<ApiResponse>(`/notifications/${id}/read`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await apiClient.post<ApiResponse>('/notifications/read-all');
    return response.data;
  },

  delete: async (id: string | number) => {
    const response = await apiClient.delete<ApiResponse>(`/notifications/${id}`);
    return response.data;
  },
};

// Documents API
export const documentsAPI = {
  getAll: async (params?: any) => {
    const response = await apiClient.get<PaginatedResponse<any>>('/documents', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await apiClient.get<ApiResponse>(`/documents/${id}`);
    return response.data;
  },

  create: async (formData: FormData) => {
    const response = await apiClient.post<ApiResponse>('/documents', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  update: async (id: string, documentData: any) => {
    const response = await apiClient.put<ApiResponse>(`/documents/${id}`, documentData);
    return response.data;
  },

  delete: async (id: string | number) => {
    const response = await apiClient.delete<ApiResponse>(`/documents/${id}`);
    return response.data;
  },
};

// Admin API
export const adminAPI = {
  getStats: async () => {
    const response = await apiClient.get<ApiResponse>('/admin/stats');
    return response.data;
  },

  getPosts: async () => {
    const response = await apiClient.get<ApiResponse>('/admin/posts');
    return response.data;
  },

  getReports: async () => {
    const response = await apiClient.get<ApiResponse>('/admin/reports');
    return response.data;
  },

  getPendingPosts: async () => {
    const response = await apiClient.get<ApiResponse>('/admin/pending-posts');
    return response.data;
  },

  moderatePost: async (id: string | number, action: 'approve' | 'delete') => {
    const response = await apiClient.post<ApiResponse>(`/admin/posts/${id}/moderate`, { action });
    return response.data;
  },

  dismissReport: async (id: string | number) => {
    const response = await apiClient.post<ApiResponse>(`/admin/reports/${id}/dismiss`);
    return response.data;
  },

  toggleUserStatus: async (id: string | number) => {
    const response = await apiClient.post<ApiResponse>(`/admin/users/${id}/toggle-status`);
    return response.data;
  },

  deleteUser: async (id: string | number) => {
    const response = await apiClient.delete<ApiResponse>(`/admin/users/${id}`);
    return response.data;
  },

  deletePost: async (id: string | number) => {
    const response = await apiClient.delete<ApiResponse>(`/admin/posts/${id}`);
    return response.data;
  },
};

// Departments API
export const departmentsAPI = {
  getAll: async () => {
    const response = await apiClient.get<ApiResponse>('/departments');
    return response.data;
  },

  getUsers: async (name: string) => {
    const response = await apiClient.get<ApiResponse>(`/departments/${encodeURIComponent(name)}/users`);
    return response.data;
  },

  create: async (deptData: any) => {
    const response = await apiClient.post<ApiResponse>('/departments', deptData);
    return response.data;
  },

  delete: async (id: string | number) => {
    const response = await apiClient.delete<ApiResponse>(`/departments/${id}`);
    return response.data;
  },

  transferUser: async (userId: string | number, department: string) => {
    const response = await apiClient.post<ApiResponse>(`/users/${userId}/transfer`, { department });
    return response.data;
  },
};

// Reactions API
export const reactionsAPI = {
  create: async (reactionData: any) => {
    const response = await apiClient.post<ApiResponse>('/reactions', reactionData);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete<ApiResponse>(`/reactions/${id}`);
    return response.data;
  },
};

// Events API (Placeholder since backend doesn't have events model yet)
export const eventsAPI = {
  getAll: async (params?: any) => {
    // Return empty results to avoid 404s until backend implements this
    return {
      success: true,
      data: [],
      pagination: { page: 1, limit: 10, total: 0, pages: 0 }
    };
  },

  create: async (eventData: any) => {
    return { success: true, message: 'Event created (stub)' };
  },

  join: async (id: string | number, status: string) => {
    return { success: true, message: 'Joined event (stub)' };
  },

  leave: async (id: string | number) => {
    return { success: true, message: 'Left event (stub)' };
  },

  getParticipants: async (id: string | number) => {
    return { success: true, data: [] };
  },

  delete: async (id: string | number) => {
    return { success: true, message: 'Event deleted (stub)' };
  }
};

// Utility functions
export const apiUtils = {
  setAuthTokens: (accessToken: string, refreshToken: string) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
  },

  clearAuthTokens: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  },

  getAccessToken: () => {
    return localStorage.getItem('accessToken');
  },

  getRefreshToken: () => {
    return localStorage.getItem('refreshToken');
  },

  isAuthenticated: () => {
    return !!localStorage.getItem('accessToken');
  },

  handleApiError: (error: any) => {
    if (error.response?.data) {
      return error.response.data;
    }
    return {
      success: false,
      message: 'Network error occurred',
      code: 'NETWORK_ERROR'
    };
  },
};

export default apiClient;
