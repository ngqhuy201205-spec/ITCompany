import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Notification } from '../types';
import { Bell, Heart, MessageSquare, User as UserIcon, Home, Trash2, CheckCircle2, Users, Calendar, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { notificationsAPI, groupsAPI } from '../services/api';

const Notifications: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const data: any = await notificationsAPI.getAll();
      const notificationList = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []);
      setNotifications(notificationList);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [user]);

  const handleRead = async (id: number) => {
    try {
      await notificationsAPI.markAsRead(id.toString());
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (e) {
      console.error('Error marking as read:', e);
    }
  };

  const handleNotificationClick = async (n: Notification) => {
    if (!n.isRead) {
      await handleRead(n.id);
    }
    
    if (['like', 'comment', 'post', 'mention'].includes(n.type) && n.relatedId) {
      navigate(`/post/${n.relatedId}`);
    } else if (n.type === 'event' && n.relatedId) {
      navigate('/events');
    } else if (n.type === 'message') {
      navigate('/messages');
    } else if (n.type === 'document') {
      navigate('/documents');
    } else if (n.type === 'group' && n.relatedId) {
      try {
        const groups: any = await groupsAPI.getAll({ userId: user?.id });
        const groupList = Array.isArray(groups.data) ? groups.data : (Array.isArray(groups) ? groups : []);
        const group = groupList.find((g: any) => g.id === n.relatedId);
        navigate('/', { state: { groupId: n.relatedId, groupName: group?.name } });
      } catch (e) {
        console.error('Error fetching group for notification:', e);
        navigate('/');
      }
    } else if (n.type === 'group') {
      navigate('/groups');
    } else if (n.type === 'moderation' || n.type === 'report') {
      navigate('/admin');
    }
  };

  const handleReadAll = async () => {
    if (!user) return;
    try {
      // Logic for read-all if available in API, otherwise loop or use a generic endpoint
      // Assuming a generic read-all endpoint exists or we use the markAsRead for all
      await Promise.all(notifications.filter(n => !n.isRead).map(n => notificationsAPI.markAsRead(n.id.toString())));
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (e) {
      console.error('Error marking all as read:', e);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await notificationsAPI.delete(id.toString());
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (e) {
      console.error('Error deleting notification:', e);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center shadow-sm">
            <Bell size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-stone-800">Thông báo</h1>
            <p className="text-stone-500 text-sm">Cập nhật những hoạt động mới nhất của bạn</p>
          </div>
        </div>
        {notifications.some(n => !n.isRead) && (
          <button 
            onClick={handleReadAll}
            className="flex items-center space-x-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-colors text-sm font-bold"
          >
            <CheckCircle2 size={18} />
            <span>Đánh dấu tất cả đã đọc</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
        {notifications.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-stone-50 text-stone-300 rounded-full flex items-center justify-center mx-auto mb-4">
              <Bell size={32} />
            </div>
            <p className="text-stone-500 font-medium">Bạn chưa có thông báo nào</p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {notifications.map((n, index) => {
              let Icon = Bell;
              let iconBg = 'bg-stone-100';
              let iconColor = 'text-stone-500';
              
              if (n.type === 'like') { Icon = Heart; iconBg = 'bg-red-50'; iconColor = 'text-red-500'; }
              if (n.type === 'comment') { Icon = MessageSquare; iconBg = 'bg-indigo-50'; iconColor = 'text-indigo-500'; }
              if (n.type === 'message') { Icon = MessageSquare; iconBg = 'bg-green-50'; iconColor = 'text-green-500'; }
              if (n.type === 'mention') { Icon = UserIcon; iconBg = 'bg-orange-50'; iconColor = 'text-orange-500'; }
              if (n.type === 'post') { Icon = Home; iconBg = 'bg-blue-50'; iconColor = 'text-blue-500'; }
              if (n.type === 'group') { Icon = Users; iconBg = 'bg-purple-50'; iconColor = 'text-purple-500'; }
              if (n.type === 'event') { Icon = Calendar; iconBg = 'bg-amber-50'; iconColor = 'text-amber-500'; }
              if (n.type === 'moderation' || n.type === 'report') { Icon = AlertTriangle; iconBg = 'bg-red-50'; iconColor = 'text-red-600'; }

              return (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  key={n.id}
                  onClick={() => handleNotificationClick(n)}
                  className={`p-6 flex items-start space-x-4 hover:bg-stone-50 cursor-pointer transition-colors group ${!n.isRead ? 'bg-indigo-50/30' : ''}`}
                >
                  <div className={`w-10 h-10 ${iconBg} ${iconColor} rounded-xl flex items-center justify-center flex-shrink-0`}>
                    <Icon size={20} fill={n.type === 'like' && !n.isRead ? 'currentColor' : 'none'} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <p className={`text-stone-800 ${!n.isRead ? 'font-bold' : 'font-medium'}`}>
                        {n.content}
                      </p>
                      <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {!n.isRead && (
                          <button 
                            onClick={() => handleRead(n.id)}
                            className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors"
                            title="Đánh dấu đã đọc"
                          >
                            <CheckCircle2 size={16} />
                          </button>
                        )}
                        <button 
                          onClick={() => handleDelete(n.id)}
                          className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Xóa thông báo"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-stone-400 mt-1">
                      {new Date(n.createdAt).toLocaleString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
