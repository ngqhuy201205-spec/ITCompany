import React, { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Home, 
  Users, 
  MessageSquare, 
  FileText, 
  Settings, 
  LogOut, 
  Bell, 
  Menu, 
  X,
  User as UserIcon,
  ShieldCheck,
  Heart,
  Search as SearchIcon,
  Calendar,
  AlertTriangle
} from 'lucide-react';
import { Notification } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { io, Socket } from 'socket.io-client';
import { notificationsAPI, groupsAPI } from '../services/api';
import MeetingReminder from './MeetingReminder';

const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const socketRef = React.useRef<Socket | null>(null);

  useEffect(() => {
    if (user) {
      const fetchNotifications = async () => {
        try {
          const data: any = await notificationsAPI.getAll();
          const list = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []);
          setNotifications(list);
        } catch (error) {
          console.error('Error fetching notifications:', error);
          setNotifications([]);
        }
      };
      
      fetchNotifications();

      socketRef.current = io();
      socketRef.current.emit('join', user.id);
      socketRef.current.on('notification', (notif: Notification) => {
        setNotifications(prev => [notif, ...prev]);
      });
    }

    return () => {
      socketRef.current?.disconnect();
    };
  }, [user]);

  const handleReadNotification = async (id: number) => {
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (e) {
      console.error('Error marking notification as read:', e);
    }
  };

  const handleReadAll = async () => {
    if (!user) return;
    try {
      await notificationsAPI.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (e) {
      console.error('Error marking all notifications as read:', e);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const navItems = [
    { name: 'Bảng tin', icon: Home, path: '/' },
    { name: 'Sự kiện', icon: Calendar, path: '/events' },
    { name: 'Phòng ban', icon: Users, path: '/groups' },
    { name: 'Tin nhắn', icon: MessageSquare, path: '/messages' },
    { name: 'Thông báo', icon: Bell, path: '/notifications' },
    { name: 'Tài liệu', icon: FileText, path: '/documents' },
    { name: 'Cá nhân', icon: UserIcon, path: `/profile/${user?.id}` },
  ];

  if (user?.role === 'admin' || user?.role === 'manager') {
    navItems.push({ name: 'Quản trị', icon: ShieldCheck, path: '/admin' });
  }

  const unreadCount = Array.isArray(notifications) ? notifications.filter(n => !n.isRead).length : 0;

  const handleNotificationClick = async (notif: Notification) => {
    await handleReadNotification(notif.id);
    setIsNotifOpen(false);
    
    if (['like', 'comment', 'post', 'mention'].includes(notif.type) && notif.relatedId) {
      navigate(`/post/${notif.relatedId}`);
    } else if (notif.type === 'event' && notif.relatedId) {
      navigate('/events');
    } else if (notif.type === 'message') {
      navigate('/messages');
    } else if (notif.type === 'document') {
      navigate('/documents');
    } else if (notif.type === 'group' && notif.relatedId) {
      try {
        const data: any = await groupsAPI.getAll();
        const groupList = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []);
        const group = groupList.find((g: any) => g.id === notif.relatedId);
        navigate('/', { state: { groupId: notif.relatedId, groupName: group?.name } });
      } catch (e) {
        navigate('/');
      }
    } else if (notif.type === 'group') {
      navigate('/groups');
    } else if (notif.type === 'moderation' || notif.type === 'report') {
      navigate('/admin');
    } else {
      navigate('/notifications');
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex">
      <MeetingReminder />
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-stone-200 fixed h-full">
        <div className="p-6 border-b border-stone-100">
          <h1 className="text-xl font-bold text-indigo-600 tracking-tight">INTRANET</h1>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${
                location.pathname === item.path 
                  ? 'bg-indigo-50 text-indigo-600' 
                  : 'text-stone-600 hover:bg-stone-50'
              }`}
            >
              <item.icon size={20} />
              <span className="font-medium">{item.name}</span>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-stone-100">
          <button
            onClick={handleLogout}
            className="flex items-center space-x-3 px-4 py-3 w-full text-stone-600 hover:bg-red-50 hover:text-red-600 rounded-xl transition-colors"
          >
            <LogOut size={20} />
            <span className="font-medium">Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 flex flex-col min-h-screen">
        {/* Header */}
        <header className="h-16 bg-white border-b border-stone-200 flex items-center justify-between px-4 sticky top-0 z-30">
          <button 
            className="md:hidden p-2 text-stone-600"
            onClick={() => setIsSidebarOpen(true)}
          >
            <Menu size={24} />
          </button>
          
          <div className="flex-1 md:flex-none">
            <h2 className="text-lg font-semibold text-stone-800 md:hidden">INTRANET</h2>
            <form onSubmit={handleSearch} className="hidden md:flex items-center relative group">
              <SearchIcon size={18} className="absolute left-3 text-stone-400 group-focus-within:text-indigo-600 transition-colors" />
              <input 
                type="text" 
                placeholder="Tìm kiếm đồng nghiệp, bài viết, nhóm, tài liệu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-stone-50 border border-stone-200 rounded-full pl-10 pr-4 py-2 text-sm w-64 lg:w-96 focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
              />
            </form>
          </div>

          <div className="flex items-center space-x-4">
            <div className="relative">
              <button 
                className="p-2 text-stone-600 hover:bg-stone-50 rounded-full relative"
                onClick={() => setIsNotifOpen(!isNotifOpen)}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full">
                    {unreadCount}
                  </span>
                )}
              </button>
              
              <AnimatePresence>
                {isNotifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden z-50"
                  >
                    <div className="p-4 border-b border-stone-100 font-semibold flex items-center justify-between">
                      <span>Thông báo</span>
                      {unreadCount > 0 && (
                        <button 
                          onClick={handleReadAll}
                          className="text-[10px] text-indigo-600 hover:underline font-bold uppercase tracking-wider"
                        >
                          Đánh dấu tất cả đã đọc
                        </button>
                      )}
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center text-stone-400 text-sm">Không có thông báo nào</div>
                      ) : (
                        notifications.map(n => {
                          let Icon = Bell;
                          let iconColor = 'text-stone-400';
                          if (n.type === 'like') { Icon = Heart; iconColor = 'text-red-500'; }
                          if (n.type === 'comment') { Icon = MessageSquare; iconColor = 'text-indigo-500'; }
                          if (n.type === 'message') { Icon = MessageSquare; iconColor = 'text-green-500'; }
                          if (n.type === 'mention') { Icon = UserIcon; iconColor = 'text-orange-500'; }
                          if (n.type === 'post') { Icon = Home; iconColor = 'text-blue-500'; }
                          if (n.type === 'group') { Icon = Users; iconColor = 'text-purple-500'; }
                          if (n.type === 'event') { Icon = Calendar; iconColor = 'text-amber-500'; }
                          if (n.type === 'moderation' || n.type === 'report') { Icon = AlertTriangle; iconColor = 'text-red-600'; }

                          return (
                            <div 
                              key={n.id} 
                              onClick={() => handleNotificationClick(n)}
                              className={`p-4 border-b border-stone-50 hover:bg-stone-50 cursor-pointer transition-colors flex items-start space-x-3 ${!n.isRead ? 'bg-indigo-50/50 border-l-4 border-l-indigo-600' : ''}`}
                            >
                              <div className={`mt-1 ${iconColor}`}>
                                <Icon size={16} fill={n.type === 'like' && !n.isRead ? 'currentColor' : 'none'} />
                              </div>
                              <div className="flex-1">
                                <p className={`text-sm ${!n.isRead ? 'font-bold text-stone-900' : 'text-stone-600'}`}>{n.content}</p>
                                <span className="text-[10px] text-stone-400">{new Date(n.createdAt).toLocaleString()}</span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                    <Link 
                      to="/notifications" 
                      onClick={() => setIsNotifOpen(false)}
                      className="p-3 text-center block text-xs font-bold text-indigo-600 hover:bg-stone-50 border-t border-stone-100 transition-colors"
                    >
                      Xem tất cả thông báo
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link to={`/profile/${user?.id}`} className="flex items-center space-x-2 p-1 pr-3 hover:bg-stone-50 rounded-full transition-colors">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center overflow-hidden border border-stone-200">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <UserIcon size={16} className="text-indigo-600" />
                )}
              </div>
              <span className="hidden sm:inline text-sm font-medium text-stone-700">{user?.name}</span>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-4 md:p-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 md:hidden"
              onClick={() => setIsSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              className="fixed inset-y-0 left-0 w-64 bg-white z-50 md:hidden flex flex-col"
            >
              <div className="p-6 border-b border-stone-100 flex items-center justify-between">
                <h1 className="text-xl font-bold text-indigo-600 tracking-tight">INTRANET</h1>
                <button onClick={() => setIsSidebarOpen(false)}><X size={24} /></button>
              </div>
              <div className="p-4 border-b border-stone-100">
                <form onSubmit={handleSearch} className="relative group">
                  <SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-indigo-600 transition-colors" />
                  <input 
                    type="text" 
                    placeholder="Tìm kiếm..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-full pl-10 pr-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
                  />
                </form>
              </div>
              <nav className="flex-1 p-4 space-y-1">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsSidebarOpen(false)}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${
                      location.pathname === item.path 
                        ? 'bg-indigo-50 text-indigo-600' 
                        : 'text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    <item.icon size={20} />
                    <span className="font-medium">{item.name}</span>
                  </Link>
                ))}
              </nav>
              <div className="p-4 border-t border-stone-100">
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-3 px-4 py-3 w-full text-stone-600 hover:bg-red-50 hover:text-red-600 rounded-xl transition-colors"
                >
                  <LogOut size={20} />
                  <span className="font-medium">Đăng xuất</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Layout;
