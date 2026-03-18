import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Post, User, Group, Event } from '../types';
import { 
  Image as ImageIcon, 
  Paperclip, 
  Send, 
  Heart, 
  MessageCircle, 
  Share2, 
  MoreHorizontal,
  Pin,
  Trash2,
  Edit2,
  Save,
  X,
  User as UserIcon,
  ArrowLeft,
  Calendar,
  ChevronRight as ChevronRightIcon,
  AlertTriangle,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPostContent, setNewPostContent] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Khác');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedPostId, setExpandedPostId] = useState<number | null>(null);
  const [editingPostId, setEditingPostId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState('Khác');
  const [removeImage, setRemoveImage] = useState(false);
  const [sharingPostId, setSharingPostId] = useState<number | null>(null);
  const [shareContent, setShareContent] = useState('');
  const [shareGroupId, setShareGroupId] = useState<number | null>(null);
  const [userGroups, setUserGroups] = useState<Group[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<number | null>(location.state?.groupId || null);
  const [activeGroupName, setActiveGroupName] = useState<string | null>(location.state?.groupName || null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmPinData, setConfirmPinData] = useState<{id: number, isPinned: boolean} | null>(null);
  const [reportPostId, setReportPostId] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [companyStats, setCompanyStats] = useState({ userCount: 0, postCount: 0, interactionCount: 0 });

  useEffect(() => {
    if (location.state?.groupId) {
      setActiveGroupId(location.state.groupId);
      setActiveGroupName(location.state.groupName);
    }
  }, [location.state]);

  const fetchPosts = async () => {
    const url = activeGroupId 
      ? `/api/posts?userId=${user?.id}&groupId=${activeGroupId}`
      : `/api/posts?userId=${user?.id}`;
    const res = await fetch(url);
    const data = await res.json();
    if (res.ok) {
      setPosts(data);
    } else {
      setActiveGroupId(null);
      setActiveGroupName(null);
    }
  };

  useEffect(() => {
    fetchPosts();
    const fetchUserGroups = async () => {
      const res = await fetch(`/api/groups?userId=${user?.id}`);
      const data = await res.json();
      setUserGroups(data.filter((g: any) => g.isMember));
    };
    if (user) fetchUserGroups();

    const fetchUpcomingEvents = async () => {
      const res = await fetch(`/api/events?userId=${user?.id}`);
      const data = await res.json();
      const upcoming = data.filter((e: Event) => new Date(e.startTime) >= new Date()).slice(0, 3);
      setUpcomingEvents(upcoming);
    };
    if (user) fetchUpcomingEvents();

    const fetchCompanyStats = async () => {
      const res = await fetch('/api/admin/stats');
      const data = await res.json();
      setCompanyStats({
        userCount: data.userCount,
        postCount: data.postCount,
        interactionCount: data.interactionCount
      });
    };
    fetchCompanyStats();
  }, [user, activeGroupId]);

  const handleGroupSelect = (groupId: number | null, groupName: string | null) => {
    setActiveGroupId(groupId);
    setActiveGroupName(groupName);
    if (!groupId) {
      navigate('/', { state: null });
    } else {
      navigate('/', { state: { groupId, groupName } });
    }
  };

  const handleReportPost = async () => {
    if (!reportPostId || !reportReason.trim()) return;
    setIsReporting(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: reportPostId,
          userId: user?.id,
          reason: reportReason
        })
      });
      if (res.ok) {
        setReportPostId(null);
        setReportReason('');
        alert('Cảm ơn bạn đã báo cáo. Chúng tôi sẽ xem xét bài viết này.');
      }
    } catch (error) {
      console.error('Report error:', error);
    } finally {
      setIsReporting(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostContent.trim() && !selectedImage && !selectedFile) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('userId', user!.id.toString());
    formData.append('content', newPostContent);
    formData.append('category', selectedCategory);
    if (selectedImage) formData.append('image', selectedImage);
    if (selectedFile) formData.append('file', selectedFile);
    if (activeGroupId) formData.append('groupId', activeGroupId.toString());

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create post');
      }
      
      if (data.status === 'pending') {
        alert(data.message);
      }

      setNewPostContent('');
      setSelectedCategory('Khác');
      setSelectedImage(null);
      setSelectedFile(null);
      fetchPosts();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (postId: number) => {
    await fetch(`/api/posts/${postId}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user?.id }),
    });
    fetchPosts();
  };

  const handleDelete = async (postId: number) => {
    await fetch(`/api/posts/${postId}`, { method: 'DELETE' });
    setConfirmDeleteId(null);
    fetchPosts();
  };

  const handlePin = async (postId: number, currentPinned: boolean) => {
    try {
      const res = await fetch(`/api/posts/${postId}/pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          isPinned: !currentPinned,
          userId: user?.id 
        }),
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to pin post');
      }
      
      setConfirmPinData(null);
      fetchPosts();
    } catch (error: any) {
      setErrorMessage(error.message);
      setTimeout(() => setErrorMessage(null), 3000);
    }
  };

  const handleUpdatePost = async (postId: number) => {
    if (!editContent.trim()) return;
    await fetch(`/api/posts/${postId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        content: editContent, 
        category: editCategory,
        removeImage: removeImage 
      }),
    });
    setEditingPostId(null);
    setRemoveImage(false);
    fetchPosts();
  };

  const handleShare = async (postId: number) => {
    const formData = new FormData();
    formData.append('userId', user!.id.toString());
    formData.append('content', shareContent);
    formData.append('sharedPostId', postId.toString());
    if (shareGroupId) formData.append('groupId', shareGroupId.toString());

    await fetch('/api/posts', {
      method: 'POST',
      body: formData,
    });
    setSharingPostId(null);
    setShareContent('');
    setShareGroupId(null);
    fetchPosts();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Group Header */}
      {activeGroupId && (
        <div className="flex items-center space-x-4 mb-2">
          <button 
            onClick={() => handleGroupSelect(null, null)}
            className="p-2 bg-white rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-stone-800">Nhóm: {activeGroupName}</h1>
            <p className="text-xs text-stone-500">Chỉ thành viên trong nhóm mới thấy các bài viết này</p>
          </div>
        </div>
      )}

      {/* Feed Filter */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-hide">
        <button 
          onClick={() => handleGroupSelect(null, null)}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap ${!activeGroupId ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-stone-500 border border-stone-200 hover:bg-stone-50'}`}
        >
          Bảng tin chung
        </button>
        {userGroups.map(group => (
          <button 
            key={group.id}
            onClick={() => handleGroupSelect(group.id, group.name)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap ${activeGroupId === group.id ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-stone-500 border border-stone-200 hover:bg-stone-50'}`}
          >
            {group.name}
          </button>
        ))}
      </div>

      {/* Company Stats Widget */}
      {!activeGroupId && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-3xl shadow-sm border border-stone-200 flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-2">
              <UserIcon size={20} />
            </div>
            <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Nhân viên</p>
            <p className="text-lg font-bold text-stone-800">{companyStats.userCount}</p>
          </div>
          <div className="bg-white p-4 rounded-3xl shadow-sm border border-stone-200 flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center mb-2">
              <Paperclip size={20} />
            </div>
            <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Bài viết</p>
            <p className="text-lg font-bold text-stone-800">{companyStats.postCount}</p>
          </div>
          <div className="bg-white p-4 rounded-3xl shadow-sm border border-stone-200 flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 bg-pink-50 text-pink-600 rounded-2xl flex items-center justify-center mb-2">
              <Heart size={20} />
            </div>
            <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Tương tác</p>
            <p className="text-lg font-bold text-stone-800">{companyStats.interactionCount}</p>
          </div>
        </div>
      )}

      {/* Upcoming Events Widget */}
      {!activeGroupId && upcomingEvents.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-sm border border-stone-200 p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <Calendar size={20} />
              </div>
              <h3 className="font-bold text-stone-800">Sự kiện sắp tới</h3>
            </div>
            <button 
              onClick={() => navigate('/events')}
              className="text-xs font-bold text-indigo-600 hover:underline flex items-center"
            >
              Xem tất cả <ChevronRightIcon size={14} />
            </button>
          </div>
          <div className="space-y-3">
            {upcomingEvents.map(event => (
              <div 
                key={event.id}
                onClick={() => navigate('/events')}
                className="flex items-center justify-between p-3 rounded-2xl bg-stone-50 border border-stone-100 hover:bg-stone-100 transition-all cursor-pointer group"
              >
                <div className="flex items-center space-x-3">
                  <div className="flex flex-col items-center justify-center w-10 h-10 bg-white rounded-xl border border-stone-100 text-indigo-600">
                    <span className="text-xs font-bold leading-none">{new Date(event.startTime).getDate()}</span>
                    <span className="text-[8px] font-bold uppercase">{new Date(event.startTime).toLocaleString('vi-VN', { month: 'short' })}</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-800 group-hover:text-indigo-600 transition-colors">{event.title}</p>
                    <p className="text-[10px] text-stone-400">{new Date(event.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {event.location}</p>
                  </div>
                </div>
                <ChevronRightIcon size={16} className="text-stone-300 group-hover:text-indigo-600 transition-all" />
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Create Post */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-sm border border-stone-200 p-4 md:p-6"
      >
        <div className="flex space-x-4">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex-shrink-0 overflow-hidden border border-stone-100">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <UserIcon className="w-full h-full p-2 text-indigo-600" />
            )}
          </div>
          <div className="flex-1">
            <textarea
              value={newPostContent}
              onChange={(e) => setNewPostContent(e.target.value)}
              placeholder="Bạn đang nghĩ gì?"
              className="w-full bg-stone-50 border-none rounded-2xl p-4 min-h-[100px] focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
            />
            
            <div className="mt-3 flex items-center space-x-2">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Chủ đề:</span>
              <select 
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-stone-50 border border-stone-200 rounded-lg px-3 py-1 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Khác">Khác</option>
                <option value="Thông báo cuộc họp">Thông báo cuộc họp</option>
                <option value="Chia sẻ kiến thức">Chia sẻ kiến thức</option>
                <option value="Tin tức nội bộ">Tin tức nội bộ</option>
              </select>
            </div>
            
            {(selectedImage || selectedFile) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedImage && (
                  <div className="relative group">
                    <img src={URL.createObjectURL(selectedImage)} className="h-20 w-20 object-cover rounded-lg" />
                    <button onClick={() => setSelectedImage(null)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md">
                      <Trash2 size={12} />
                    </button>
                  </div>
                )}
                {selectedFile && (
                  <div className="bg-stone-100 px-3 py-1 rounded-full text-xs flex items-center space-x-2">
                    <Paperclip size={12} />
                    <span className="truncate max-w-[100px]">{selectedFile.name}</span>
                    <button onClick={() => setSelectedFile(null)} className="text-red-500"><Trash2 size={12} /></button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-4">
              <div className="flex space-x-2">
                <label className="p-2 text-stone-500 hover:bg-stone-50 rounded-full cursor-pointer transition-colors">
                  <ImageIcon size={20} />
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setSelectedImage(e.target.files?.[0] || null)} />
                </label>
                <label className="p-2 text-stone-500 hover:bg-stone-50 rounded-full cursor-pointer transition-colors">
                  <Paperclip size={20} />
                  <input type="file" className="hidden" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
                </label>
              </div>
              <button
                onClick={handleCreatePost}
                disabled={loading || (!newPostContent.trim() && !selectedImage && !selectedFile)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-xl font-semibold transition-all flex items-center space-x-2 disabled:opacity-50"
              >
                <Send size={18} />
                <span>Đăng</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Posts Feed */}
      <div className="space-y-6">
        {posts.map((post) => (
          <motion.article 
            key={post.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden ${post.isPinned ? 'ring-2 ring-indigo-500 ring-offset-2' : ''}`}
          >
            {post.isPinned && (
              <div className="bg-indigo-50 px-6 py-2 flex items-center space-x-2 text-indigo-600 text-xs font-bold uppercase tracking-wider">
                <Pin size={14} />
                <span>Đã ghim</span>
              </div>
            )}
            
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 overflow-hidden border border-stone-100">
                    {post.userAvatar ? (
                      <img src={post.userAvatar} alt={post.userName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <UserIcon className="w-full h-full p-2 text-indigo-600" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-800">{post.userName}</h4>
                    <div className="flex items-center space-x-2">
                      <p className="text-xs text-stone-400">{new Date(post.createdAt).toLocaleString()}</p>
                      {post.category && post.category !== 'Khác' && (
                        <>
                          <span className="text-stone-300">•</span>
                          <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">
                            {post.category}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                
                {(user?.id === post.userId || user?.role === 'admin') && (
                  <div className="relative group">
                    <button className="p-2 text-stone-400 hover:bg-stone-50 rounded-full">
                      <MoreHorizontal size={20} />
                    </button>
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-stone-200 hidden group-hover:block z-10 overflow-hidden">
                      {user?.role === 'admin' && (
                        <button 
                          onClick={() => setConfirmPinData({ id: post.id, isPinned: !!post.isPinned })}
                          className="w-full text-left px-4 py-3 text-sm hover:bg-stone-50 flex items-center space-x-2"
                        >
                          <Pin size={16} />
                          <span>{post.isPinned ? 'Bỏ ghim' : 'Ghim bài viết'}</span>
                        </button>
                      )}
                      {user?.id === post.userId && (
                        <button 
                          onClick={() => {
                            setEditingPostId(post.id);
                            setEditContent(post.content);
                            setEditCategory(post.category || 'Khác');
                            setRemoveImage(false);
                          }}
                          className="w-full text-left px-4 py-3 text-sm hover:bg-stone-50 flex items-center space-x-2"
                        >
                          <Edit2 size={16} />
                          <span>Chỉnh sửa</span>
                        </button>
                      )}
                      <button 
                        onClick={() => setConfirmDeleteId(post.id)}
                        className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2"
                      >
                        <Trash2 size={16} />
                        <span>Xóa bài viết</span>
                      </button>
                      {user?.id !== post.userId && (
                        <button 
                          onClick={() => setReportPostId(post.id)}
                          className="w-full text-left px-4 py-3 text-sm hover:bg-stone-50 flex items-center space-x-2 text-red-600"
                        >
                          <AlertTriangle size={16} />
                          <span>Báo cáo bài viết</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {editingPostId === post.id ? (
                <div className="mb-4 space-y-3">
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-2xl p-4 min-h-[100px] focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
                  />
                  
                  {post.image && !removeImage && (
                    <div className="relative inline-block">
                      <img src={post.image} className="h-20 w-auto rounded-lg border border-stone-200" />
                      <button 
                        onClick={() => setRemoveImage(true)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition-colors"
                        title="Xóa ảnh"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}

                  {removeImage && (
                    <div className="text-xs text-red-500 font-medium flex items-center space-x-1">
                      <ImageIcon size={12} />
                      <span>Ảnh sẽ bị xóa sau khi lưu</span>
                      <button onClick={() => setRemoveImage(false)} className="text-indigo-600 hover:underline ml-2">Hoàn tác</button>
                    </div>
                  )}

                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Chủ đề:</span>
                    <select 
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="bg-stone-50 border border-stone-200 rounded-lg px-3 py-1 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="Khác">Khác</option>
                      <option value="Thông báo cuộc họp">Thông báo cuộc họp</option>
                      <option value="Chia sẻ kiến thức">Chia sẻ kiến thức</option>
                      <option value="Tin tức nội bộ">Tin tức nội bộ</option>
                    </select>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <button 
                      onClick={() => {
                        setEditingPostId(null);
                        setRemoveImage(false);
                      }}
                      className="px-4 py-1.5 text-sm font-semibold text-stone-500 hover:bg-stone-50 rounded-lg transition-colors"
                    >
                      Hủy
                    </button>
                    <button 
                      onClick={() => handleUpdatePost(post.id)}
                      className="px-4 py-1.5 text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg transition-colors flex items-center space-x-1"
                    >
                      <Save size={14} />
                      <span>Lưu</span>
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-stone-700 whitespace-pre-wrap mb-4">{post.content}</p>
              )}

              {post.image && (
                <div className="rounded-2xl overflow-hidden mb-4 border border-stone-100">
                  <img src={post.image} alt="Post content" className="w-full h-auto max-h-[500px] object-cover" referrerPolicy="no-referrer" />
                </div>
              )}

              {post.sharedPostId && (
                <div className="border border-stone-200 rounded-2xl p-4 mb-4 bg-stone-50 relative">
                  <div className="absolute top-4 right-4 text-stone-300">
                    <Share2 size={16} />
                  </div>
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="w-6 h-6 rounded-full bg-stone-200 overflow-hidden">
                      {post.sharedUserAvatar ? (
                        <img src={post.sharedUserAvatar} className="w-full h-full object-cover" />
                      ) : (
                        <UserIcon className="w-full h-full p-1 text-stone-400" />
                      )}
                    </div>
                    <span className="text-sm font-bold text-stone-700">{post.sharedUserName}</span>
                  </div>
                  <p className="text-sm text-stone-600 mb-2">{post.sharedContent}</p>
                  {post.sharedImage && (
                    <img src={post.sharedImage} className="rounded-xl max-h-[300px] w-full object-cover" />
                  )}
                </div>
              )}

              {post.file && (
                <a 
                  href={post.file} 
                  download={post.fileName}
                  className="flex items-center space-x-3 p-4 bg-stone-50 rounded-2xl border border-stone-100 mb-4 hover:bg-stone-100 transition-colors"
                >
                  <div className="p-2 bg-white rounded-lg shadow-sm">
                    <Paperclip size={20} className="text-indigo-600" />
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-medium text-stone-800 truncate">{post.fileName}</p>
                    <p className="text-xs text-stone-400">Nhấn để tải xuống</p>
                  </div>
                </a>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-stone-50">
                <div className="flex items-center space-x-6">
                  <button 
                    onClick={() => handleLike(post.id)}
                    className={`flex items-center space-x-2 transition-colors ${post.isLiked ? 'text-red-500' : 'text-stone-500 hover:text-red-500'}`}
                  >
                    <Heart size={20} fill={post.isLiked ? 'currentColor' : 'none'} />
                    <span className="text-sm font-medium">{post.likesCount}</span>
                  </button>
                  <button 
                    onClick={() => setExpandedPostId(expandedPostId === post.id ? null : post.id)}
                    className="flex items-center space-x-2 text-stone-500 hover:text-indigo-600 transition-colors"
                  >
                    <MessageCircle size={20} />
                    <span className="text-sm font-medium">{post.commentsCount}</span>
                  </button>
                </div>
                <button 
                  onClick={() => setSharingPostId(sharingPostId === post.id ? null : post.id)}
                  className="text-stone-400 hover:text-indigo-600 transition-colors"
                >
                  <Share2 size={20} />
                </button>
              </div>

              {sharingPostId === post.id && (
                <div className="mt-4 p-4 bg-indigo-50 rounded-2xl space-y-3">
                  <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Chia sẻ bài viết</p>
                  <textarea 
                    value={shareContent}
                    onChange={(e) => setShareContent(e.target.value)}
                    placeholder="Viết lời bình cho bài chia sẻ..."
                    className="w-full bg-white border border-indigo-100 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Chia sẻ vào:</span>
                    <select 
                      value={shareGroupId || ''}
                      onChange={(e) => setShareGroupId(e.target.value ? parseInt(e.target.value) : null)}
                      className="bg-white border border-indigo-100 rounded-lg px-2 py-1 text-[10px] outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">Bảng tin chung</option>
                      {userGroups.map(group => (
                        <option key={group.id} value={group.id}>{group.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <button onClick={() => setSharingPostId(null)} className="text-xs font-bold text-stone-500 px-3 py-1">Hủy</button>
                    <button onClick={() => handleShare(post.id)} className="bg-indigo-600 text-white text-xs font-bold px-4 py-1.5 rounded-lg">Chia sẻ ngay</button>
                  </div>
                </div>
              )}

              {/* Comments Section */}
              <AnimatePresence>
                {expandedPostId === post.id && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mt-6 pt-6 border-t border-stone-50 space-y-4 overflow-hidden"
                  >
                    <CommentSection postId={post.id} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.article>
        ))}
      </div>

      {/* Confirmation Modals */}
      <AnimatePresence>
        {reportPostId && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl"
            >
              <h2 className="text-xl font-bold mb-4 flex items-center text-red-600">
                <AlertTriangle size={24} className="mr-2" />
                Báo cáo bài viết
              </h2>
              <p className="text-sm text-stone-500 mb-4">Vui lòng cho chúng tôi biết lý do bạn báo cáo bài viết này:</p>
              <textarea 
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-2xl outline-none focus:ring-2 focus:ring-red-500 min-h-[120px] resize-none mb-6"
                placeholder="Lý do báo cáo (ví dụ: nội dung không phù hợp, quấy rối...)"
              />
              <div className="flex space-x-3">
                <button 
                  onClick={() => {
                    setReportPostId(null);
                    setReportReason('');
                  }}
                  className="flex-1 px-4 py-3 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors"
                >
                  Hủy
                </button>
                <button 
                  onClick={handleReportPost}
                  disabled={isReporting || !reportReason.trim()}
                  className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-colors shadow-md disabled:opacity-50"
                >
                  {isReporting ? 'Đang gửi...' : 'Gửi báo cáo'}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {confirmDeleteId && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl text-center"
            >
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 size={32} />
              </div>
              <h3 className="text-xl font-bold text-stone-800 mb-2">Xác nhận xóa?</h3>
              <p className="text-stone-500 mb-6">Hành động này không thể hoàn tác. Bạn có chắc chắn muốn xóa bài viết này?</p>
              <div className="flex space-x-3">
                <button 
                  onClick={() => setConfirmDeleteId(null)}
                  className="flex-1 px-4 py-2 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors"
                >
                  Hủy
                </button>
                <button 
                  onClick={() => handleDelete(confirmDeleteId)}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-colors"
                >
                  Xóa ngay
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {confirmPinData && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl text-center"
            >
              <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Pin size={32} />
              </div>
              <h3 className="text-xl font-bold text-stone-800 mb-2">
                {confirmPinData.isPinned ? 'Bỏ ghim bài viết?' : 'Ghim bài viết?'}
              </h3>
              <p className="text-stone-500 mb-6">
                {confirmPinData.isPinned 
                  ? 'Bài viết sẽ không còn xuất hiện ở đầu bảng tin.' 
                  : 'Bài viết này sẽ luôn xuất hiện ở đầu bảng tin của mọi người.'}
              </p>
              <div className="flex space-x-3">
                <button 
                  onClick={() => setConfirmPinData(null)}
                  className="flex-1 px-4 py-2 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors"
                >
                  Hủy
                </button>
                <button 
                  onClick={() => handlePin(confirmPinData.id, confirmPinData.isPinned)}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
                >
                  Xác nhận
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {errorMessage && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="bg-red-600 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center space-x-2"
            >
              <X size={18} />
              <span className="font-bold text-sm">{errorMessage}</span>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const CommentSection: React.FC<{ postId: number }> = ({ postId }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<any | null>(null);

  const fetchComments = async () => {
    const res = await fetch(`/api/posts/${postId}/comments`);
    const data = await res.json();
    setComments(data);
  };

  useEffect(() => {
    fetchComments();
  }, [postId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    await fetch(`/api/posts/${postId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        userId: user?.id, 
        content: newComment,
        parentId: replyTo?.id || null
      }),
    });
    setNewComment('');
    setReplyTo(null);
    fetchComments();
  };

  const organizeComments = (list: any[]) => {
    const map: any = {};
    const roots: any[] = [];
    list.forEach(c => {
      map[c.id] = { ...c, replies: [] };
    });
    list.forEach(c => {
      if (c.parentId && map[c.parentId]) {
        map[c.parentId].replies.push(map[c.id]);
      } else {
        roots.push(map[c.id]);
      }
    });
    return roots;
  };

  const commentTree = organizeComments(comments);

  const CommentItem: React.FC<{ comment: any, isReply?: boolean }> = ({ comment, isReply = false }) => (
    <div className="space-y-3">
      <div className="flex space-x-3">
        <div className={`${isReply ? 'w-6 h-6' : 'w-8 h-8'} rounded-full bg-stone-100 overflow-hidden flex-shrink-0`}>
          {comment.userAvatar ? (
            <img src={comment.userAvatar} className="w-full h-full object-cover" />
          ) : (
            <UserIcon className="w-full h-full p-2 text-stone-400" />
          )}
        </div>
        <div className="flex-1">
          <div className="bg-stone-50 rounded-2xl px-4 py-2">
            <p className="text-xs font-bold text-stone-800">{comment.userName}</p>
            <p className="text-sm text-stone-600">{comment.content}</p>
          </div>
          <div className="flex items-center space-x-4 mt-1 ml-2">
            <button 
              onClick={() => {
                setReplyTo(comment);
                setNewComment(`@${comment.userName} `);
              }}
              className="text-[10px] font-bold text-stone-400 hover:text-indigo-600 uppercase tracking-wider"
            >
              Trả lời
            </button>
            <span className="text-[10px] text-stone-300">{new Date(comment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>
      </div>
      {comment.replies.length > 0 && (
        <div className="ml-8 border-l-2 border-stone-100 pl-4 space-y-3">
          {comment.replies.map((reply: any) => (
            <CommentItem key={reply.id} comment={reply} isReply />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {commentTree.map(comment => (
          <CommentItem key={comment.id} comment={comment} />
        ))}
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-2">
        {replyTo && (
          <div className="flex items-center justify-between bg-indigo-50 px-3 py-1 rounded-lg">
            <span className="text-[10px] text-indigo-600 font-medium">Đang trả lời {replyTo.userName}</span>
            <button onClick={() => setReplyTo(null)} className="text-indigo-600"><X size={12} /></button>
          </div>
        )}
        <div className="flex items-center space-x-2">
          <input 
            type="text" 
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder={replyTo ? "Viết câu trả lời..." : "Viết bình luận..."}
            className="flex-1 bg-stone-50 border border-stone-100 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button type="submit" className="text-indigo-600 p-2 hover:bg-indigo-50 rounded-full">
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
};

export default Dashboard;
