import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Group, Post } from '../types';
import { POSITIONS } from '../constants';
import { adminAPI, usersAPI, groupsAPI, departmentsAPI } from '../services/api';
import { 
  Users, 
  UserPlus, 
  Lock, 
  Unlock,
  Trash2, 
  Activity, 
  FileText,
  Plus,
  Building2,
  Layers,
  ChevronRight,
  Search,
  BarChart3,
  TrendingUp,
  MessageSquare,
  ArrowLeft,
  ShieldAlert,
  Check,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const Admin: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'groups' | 'departments' | 'posts' | 'moderation'>('stats');
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [pendingPosts, setPendingPosts] = useState<Post[]>([]);
  const [departments, setDepartments] = useState<{id: number, name: string}[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({ 
    userCount: 0, 
    postCount: 0, 
    commentCount: 0,
    likeCount: 0,
    activeUsers: 0, 
    interactionCount: 0,
    topUsers: [] as {name: string, avatar: string, activityCount: number}[]
  });
  
  // Modals
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState<{id: number, name: string} | null>(null);
  const [deptUsers, setDeptUsers] = useState<User[]>([]);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferUserId, setTransferUserId] = useState<number | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    message: string;
    onConfirm: () => void;
    type: 'delete' | 'warning';
  } | null>(null);

  // Form States
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'employee', department: '', position: '' });
  const [newGroup, setNewGroup] = useState({ name: '', description: '' });
  const [newDeptName, setNewDeptName] = useState('');

  const fetchData = async () => {
    try {
      const [usersData, groupsData, deptsData, statsData, postsData, reportsData, pendingData]: any[] = await Promise.all([
        usersAPI.getAll(),
        groupsAPI.getAll(),
        departmentsAPI.getAll(),
        adminAPI.getStats(),
        adminAPI.getPosts(),
        adminAPI.getReports(),
        adminAPI.getPendingPosts()
      ]);

      const safeArray = (data: any) => Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);

      setUsers(safeArray(usersData));
      setGroups(safeArray(groupsData));
      setDepartments(safeArray(deptsData));
      setStats(statsData?.data || statsData || stats);
      setPosts(safeArray(postsData));
      setReports(safeArray(reportsData));
      setPendingPosts(safeArray(pendingData));
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleModeratePost = async (id: number, action: 'approve' | 'delete') => {
    try {
      await adminAPI.moderatePost(id, action);
      fetchData();
    } catch (error) {
      console.error('Failed to moderate post:', error);
    }
  };

  const handleDismissReport = async (id: number) => {
    try {
      await adminAPI.dismissReport(id);
      fetchData();
    } catch (error) {
      console.error('Failed to dismiss report:', error);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await usersAPI.create(newUser);
      setIsUserModalOpen(false);
      setNewUser({ name: '', email: '', password: '', role: 'employee', department: '', position: '' });
      fetchData();
    } catch (error) {
      console.error('Failed to add user:', error);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await groupsAPI.create({ ...newGroup });
      setIsGroupModalOpen(false);
      setNewGroup({ name: '', description: '' });
      fetchData();
    } catch (error) {
      console.error('Failed to create group:', error);
    }
  };

  const handleAddDept = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await departmentsAPI.create({ name: newDeptName });
      setIsDeptModalOpen(false);
      setNewDeptName('');
      fetchData();
    } catch (error) {
      console.error('Failed to create department:', error);
    }
  };

  const fetchDeptUsers = async (deptName: string) => {
    try {
      const data: any = await departmentsAPI.getUsers(deptName);
      setDeptUsers(Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []));
    } catch (error) {
      console.error('Failed to fetch department users:', error);
    }
  };

  const handleTransferUser = async (userId: number, deptName: string) => {
    try {
      await departmentsAPI.transferUser(userId, deptName);
      setIsTransferModalOpen(false);
      if (selectedDept) fetchDeptUsers(selectedDept.name);
      fetchData();
    } catch (error) {
      console.error('Failed to transfer user:', error);
    }
  };

  const handleDeleteGroup = async (id: number) => {
    setConfirmAction({
      message: 'Xóa nhóm này sẽ xóa toàn bộ bài viết và thành viên liên quan. Bạn chắc chứ?',
      type: 'delete',
      onConfirm: async () => {
        try {
          await groupsAPI.delete(id.toString());
          setConfirmAction(null);
          fetchData();
        } catch (error) {
          console.error('Failed to delete group:', error);
        }
      }
    });
  };

  const handleDeleteDept = async (id: number) => {
    setConfirmAction({
      message: 'Bạn có chắc chắn muốn xóa phòng ban này?',
      type: 'delete',
      onConfirm: async () => {
        try {
          await departmentsAPI.delete(id);
          setConfirmAction(null);
          fetchData();
        } catch (error) {
          console.error('Failed to delete department:', error);
        }
      }
    });
  };

  const handleDeleteUser = async (id: number) => {
    setConfirmAction({
      message: 'Bạn có chắc chắn muốn xóa nhân viên này?',
      type: 'delete',
      onConfirm: async () => {
        try {
          await adminAPI.deleteUser(id);
          setConfirmAction(null);
          fetchData();
        } catch (error) {
          console.error('Failed to delete user:', error);
        }
      }
    });
  };

  const handleToggleUserStatus = async (id: number) => {
    try {
      await adminAPI.toggleUserStatus(id);
      fetchData();
    } catch (error) {
      console.error('Failed to toggle user status:', error);
    }
  };

  const handleDeletePost = async (id: number) => {
    setConfirmAction({
      message: 'Bạn có chắc chắn muốn xóa bài viết này?',
      type: 'delete',
      onConfirm: async () => {
        try {
          await adminAPI.deletePost(id);
          setConfirmAction(null);
          fetchData();
        } catch (error) {
          console.error('Failed to delete post:', error);
        }
      }
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Quản trị hệ thống</h1>
          <p className="text-stone-500">Quản lý nhân sự, phòng ban và nhóm làm việc</p>
        </div>
        <div className="flex space-x-2">
          {activeTab === 'users' && currentUser?.role === 'admin' && (
            <button onClick={() => setIsUserModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl font-semibold flex items-center space-x-2 transition-all shadow-md active:scale-95">
              <UserPlus size={18} />
              <span>Thêm nhân viên</span>
            </button>
          )}
          {activeTab === 'groups' && (currentUser?.role === 'admin' || currentUser?.role === 'manager') && (
            <button onClick={() => setIsGroupModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl font-semibold flex items-center space-x-2 transition-all shadow-md active:scale-95">
              <Plus size={18} />
              <span>Tạo nhóm mới</span>
            </button>
          )}
          {activeTab === 'departments' && currentUser?.role === 'admin' && (
            <button onClick={() => setIsDeptModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl font-semibold flex items-center space-x-2 transition-all shadow-md active:scale-95">
              <Building2 size={18} />
              <span>Thêm phòng ban</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-stone-200 flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center flex-shrink-0">
            <Users size={20} />
          </div>
          <div>
            <p className="text-[10px] text-stone-500 font-bold uppercase tracking-wider">Nhân viên</p>
            <p className="text-xl font-bold text-stone-800">{stats.userCount}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-stone-200 flex items-center space-x-3">
          <div className="w-10 h-10 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center flex-shrink-0">
            <Activity size={20} />
          </div>
          <div>
            <p className="text-[10px] text-stone-500 font-bold uppercase tracking-wider">Online</p>
            <p className="text-xl font-bold text-stone-800">{stats.activeUsers}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-stone-200 flex items-center space-x-3">
          <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center flex-shrink-0">
            <FileText size={20} />
          </div>
          <div>
            <p className="text-[10px] text-stone-500 font-bold uppercase tracking-wider">Bài viết</p>
            <p className="text-xl font-bold text-stone-800">{stats.postCount}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-stone-200 flex items-center space-x-3">
          <div className="w-10 h-10 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center flex-shrink-0">
            <MessageSquare size={20} />
          </div>
          <div>
            <p className="text-[10px] text-stone-500 font-bold uppercase tracking-wider">Bình luận</p>
            <p className="text-xl font-bold text-stone-800">{stats.commentCount}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-stone-200 flex items-center space-x-3">
          <div className="w-10 h-10 bg-pink-100 text-pink-600 rounded-2xl flex items-center justify-center flex-shrink-0">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className="text-[10px] text-stone-500 font-bold uppercase tracking-wider">Tương tác</p>
            <p className="text-xl font-bold text-stone-800">{stats.interactionCount}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Tabs */}
          <div className="flex flex-wrap gap-1 bg-stone-200/50 p-1 rounded-2xl w-fit">
            <button 
              onClick={() => setActiveTab('stats')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'stats' ? 'bg-white text-indigo-600 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
            >
              Thống kê
            </button>
            <button 
              onClick={() => setActiveTab('users')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'users' ? 'bg-white text-indigo-600 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
            >
              Nhân viên
            </button>
            <button 
              onClick={() => setActiveTab('posts')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'posts' ? 'bg-white text-indigo-600 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
            >
              Bài viết
            </button>
            <button 
              onClick={() => setActiveTab('groups')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'groups' ? 'bg-white text-indigo-600 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
            >
              Nhóm
            </button>
            <button 
              onClick={() => setActiveTab('departments')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'departments' ? 'bg-white text-indigo-600 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
            >
              Phòng ban
            </button>
            <button 
              onClick={() => setActiveTab('moderation')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'moderation' ? 'bg-white text-indigo-600 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
            >
              Kiểm duyệt
              {(reports.length > 0 || pendingPosts.length > 0) && (
                <span className="ml-2 bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                  {reports.length + pendingPosts.length}
                </span>
              )}
            </button>
          </div>

          {/* Search Bar for relevant tabs */}
          {['users', 'posts', 'groups'].includes(activeTab) && (
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
              <input 
                type="text" 
                placeholder={`Tìm kiếm ${activeTab === 'users' ? 'nhân viên' : activeTab === 'posts' ? 'bài viết' : 'nhóm'}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white border border-stone-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm transition-all"
              />
            </div>
          )}

          {/* Content Area */}
          <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
            {activeTab === 'stats' && (
              <div className="p-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-stone-50 p-6 rounded-3xl border border-stone-100">
                    <h3 className="text-sm font-bold text-stone-500 uppercase tracking-wider mb-4">Tổng quan hệ thống</h3>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-stone-600">Tổng số người dùng</span>
                        <span className="font-bold text-stone-800">{stats.userCount}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-stone-600">Tổng số bài viết</span>
                        <span className="font-bold text-stone-800">{stats.postCount}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-stone-600">Tổng số bình luận</span>
                        <span className="font-bold text-stone-800">{stats.commentCount}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-stone-600">Tổng số lượt thích</span>
                        <span className="font-bold text-stone-800">{stats.likeCount}</span>
                      </div>
                      <div className="pt-4 border-t border-stone-200 flex justify-between items-center">
                        <span className="font-bold text-stone-800">Tổng tương tác</span>
                        <span className="font-bold text-indigo-600 text-lg">{stats.interactionCount}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-stone-50 p-6 rounded-3xl border border-stone-100">
                    <h3 className="text-sm font-bold text-stone-500 uppercase tracking-wider mb-4">Người dùng hoạt động nhiều nhất</h3>
                    <div className="space-y-4">
                      {stats.topUsers.map((u, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-stone-200 overflow-hidden">
                              {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : <Users size={16} className="m-2 text-stone-400" />}
                            </div>
                            <span className="text-sm font-medium text-stone-700">{u.name}</span>
                          </div>
                          <span className="text-xs font-bold text-indigo-600">{u.activityCount} hoạt động</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100">
                  <div className="flex items-center space-x-3 mb-4">
                    <Activity className="text-indigo-600" size={20} />
                    <h3 className="font-bold text-indigo-900">Trạng thái thời gian thực</h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-indigo-800 font-medium">{stats.activeUsers} nhân viên đang trực tuyến</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4 font-bold">Họ tên</th>
                      <th className="px-6 py-4 font-bold">Email</th>
                      <th className="px-6 py-4 font-bold">Vai trò</th>
                      <th className="px-6 py-4 font-bold text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-50">
                    {users.filter(u => 
                      u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      u.email.toLowerCase().includes(searchTerm.toLowerCase())
                    ).map((u) => (
                      <tr key={u.id} className="hover:bg-stone-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-stone-100 overflow-hidden">
                              {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : <Users size={16} className="m-2 text-stone-400" />}
                            </div>
                            <span className="font-medium text-stone-800">{u.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-stone-500">{u.email}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            u.role === 'admin' ? 'bg-red-100 text-red-600' : 
                            u.role === 'manager' ? 'bg-blue-100 text-blue-600' : 
                            u.role === 'locked' ? 'bg-black text-white' : 'bg-stone-100 text-stone-600'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          {currentUser?.role === 'admin' && u.id !== currentUser.id && (
                            <>
                              <button 
                                onClick={() => handleToggleUserStatus(u.id)}
                                className={`p-2 rounded-lg transition-colors ${u.role === 'locked' ? 'text-green-600 hover:bg-green-50' : 'text-stone-400 hover:text-orange-600 hover:bg-orange-50'}`}
                                title={u.role === 'locked' ? 'Mở khóa' : 'Khóa tài khoản'}
                              >
                                {u.role === 'locked' ? <Unlock size={18} /> : <Lock size={18} />}
                              </button>
                              <button 
                                onClick={() => handleDeleteUser(u.id)}
                                className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Xóa tài khoản"
                              >
                                <Trash2 size={18} />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'posts' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4 font-bold">Người đăng</th>
                      <th className="px-6 py-4 font-bold">Nội dung</th>
                      <th className="px-6 py-4 font-bold">Ngày đăng</th>
                      <th className="px-6 py-4 font-bold text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-50">
                    {posts.filter(p => 
                      p.userName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      p.content.toLowerCase().includes(searchTerm.toLowerCase())
                    ).map((p: any) => (
                      <tr key={p.id} className="hover:bg-stone-50/50 transition-colors">
                        <td className="px-6 py-4 font-medium text-stone-800">{p.userName}</td>
                        <td className="px-6 py-4 text-sm text-stone-500 truncate max-w-xs">{p.content}</td>
                        <td className="px-6 py-4 text-sm text-stone-500">{new Date(p.createdAt).toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            onClick={() => handleDeletePost(p.id)}
                            className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'groups' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4 font-bold">Tên nhóm</th>
                      <th className="px-6 py-4 font-bold">Mô tả</th>
                      <th className="px-6 py-4 font-bold">Thành viên</th>
                      <th className="px-6 py-4 font-bold text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-50">
                    {groups.filter(g => 
                      g.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      g.description.toLowerCase().includes(searchTerm.toLowerCase())
                    ).map((g) => (
                      <tr key={g.id} className="hover:bg-stone-50/50 transition-colors">
                        <td className="px-6 py-4 font-medium text-stone-800">{g.name}</td>
                        <td className="px-6 py-4 text-sm text-stone-500 truncate max-w-xs">{g.description}</td>
                        <td className="px-6 py-4 text-sm text-stone-500">{g.memberCount}</td>
                        <td className="px-6 py-4 text-right">
                          {(currentUser?.role === 'admin' || currentUser?.role === 'manager') && (
                            <button 
                              onClick={() => handleDeleteGroup(g.id)}
                              className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'departments' && (
              <div className="p-6 space-y-6">
                {!selectedDept ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
                        <tr>
                          <th className="px-6 py-4 font-bold">Tên phòng ban</th>
                          <th className="px-6 py-4 font-bold text-right">Hành động</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-50">
                        {departments.map((d) => (
                          <tr key={d.id} className="hover:bg-stone-50/50 transition-colors">
                            <td className="px-6 py-4">
                              <button 
                                onClick={() => {
                                  setSelectedDept(d);
                                  fetchDeptUsers(d.name);
                                }}
                                className="font-medium text-stone-800 hover:text-indigo-600 flex items-center space-x-2"
                              >
                                <Building2 size={18} />
                                <span>{d.name}</span>
                              </button>
                            </td>
                            <td className="px-6 py-4 text-right space-x-2">
                              <button 
                                onClick={() => {
                                  setSelectedDept(d);
                                  fetchDeptUsers(d.name);
                                }}
                                className="text-sm font-bold text-indigo-600 hover:underline"
                              >
                                Xem nhân viên
                              </button>
                              {currentUser?.role === 'admin' && (
                                <button 
                                  onClick={() => handleDeleteDept(d.id)}
                                  className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                  <Trash2 size={18} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <button 
                        onClick={() => setSelectedDept(null)}
                        className="flex items-center space-x-2 text-stone-500 hover:text-stone-800 font-bold text-sm"
                      >
                        <ArrowLeft size={18} />
                        <span>Quay lại danh sách phòng ban</span>
                      </button>
                      <h3 className="text-lg font-bold text-stone-800">{selectedDept.name}</h3>
                      <button 
                        onClick={() => setIsTransferModalOpen(true)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2"
                      >
                        <Plus size={16} />
                        <span>Thêm nhân viên</span>
                      </button>
                    </div>

                    <div className="overflow-x-auto border border-stone-100 rounded-2xl">
                      <table className="w-full text-left">
                        <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
                          <tr>
                            <th className="px-6 py-4 font-bold">Nhân viên</th>
                            <th className="px-6 py-4 font-bold">Chức vụ</th>
                            <th className="px-6 py-4 font-bold text-right">Hành động</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-50">
                          {deptUsers.length === 0 ? (
                            <tr>
                              <td colSpan={3} className="px-6 py-8 text-center text-stone-400 italic">
                                Chưa có nhân viên nào trong phòng ban này
                              </td>
                            </tr>
                          ) : (
                            deptUsers.map((u) => (
                              <tr key={u.id} className="hover:bg-stone-50/50 transition-colors">
                                <td className="px-6 py-4">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-8 h-8 rounded-full bg-stone-100 overflow-hidden">
                                      {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : <Users size={16} className="m-2 text-stone-400" />}
                                    </div>
                                    <div>
                                      <p className="font-medium text-stone-800 text-sm">{u.name}</p>
                                      <p className="text-xs text-stone-500">{u.email}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-stone-600">{u.position || 'Chưa cập nhật'}</td>
                                <td className="px-6 py-4 text-right">
                                  <button 
                                    onClick={() => handleTransferUser(u.id, '')}
                                    className="text-xs font-bold text-red-600 hover:underline"
                                  >
                                    Gỡ khỏi phòng
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'moderation' && (
              <div className="space-y-8">
                {/* Pending Posts */}
                <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
                  <div className="px-6 py-4 border-bottom border-stone-100 bg-stone-50/50 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <ShieldAlert size={18} className="text-orange-500" />
                      <h3 className="font-bold text-stone-800">Bài viết chờ duyệt</h3>
                    </div>
                    <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">{pendingPosts.length} bài viết</span>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {pendingPosts.length === 0 ? (
                      <div className="p-8 text-center text-stone-400 italic">Không có bài viết nào đang chờ duyệt</div>
                    ) : (
                      pendingPosts.map(post => (
                        <div key={post.id} className="p-6 hover:bg-stone-50/50 transition-colors">
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 rounded-full bg-stone-100 overflow-hidden">
                                {post.userAvatar ? <img src={post.userAvatar} className="w-full h-full object-cover" /> : <Users size={20} className="m-2.5 text-stone-400" />}
                              </div>
                              <div>
                                <p className="font-bold text-stone-800">{post.userName}</p>
                                <p className="text-xs text-stone-500">{new Date(post.createdAt).toLocaleString()}</p>
                              </div>
                            </div>
                            <div className="flex space-x-2">
                              <button 
                                onClick={() => handleModeratePost(post.id, 'approve')}
                                className="p-2 bg-green-100 text-green-600 rounded-xl hover:bg-green-200 transition-colors"
                                title="Duyệt bài"
                              >
                                <Check size={18} />
                              </button>
                              <button 
                                onClick={() => handleModeratePost(post.id, 'delete')}
                                className="p-2 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-colors"
                                title="Xóa bài"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </div>
                          <p className="text-stone-700 text-sm line-clamp-3 mb-3">{post.content}</p>
                          {post.image && <img src={post.image} className="w-32 h-20 object-cover rounded-lg border border-stone-200" />}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Reports */}
                <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
                  <div className="px-6 py-4 border-bottom border-stone-100 bg-stone-50/50 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <ShieldAlert size={18} className="text-red-500" />
                      <h3 className="font-bold text-stone-800">Báo cáo vi phạm</h3>
                    </div>
                    <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">{reports.length} báo cáo</span>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {reports.length === 0 ? (
                      <div className="p-8 text-center text-stone-400 italic">Không có báo cáo vi phạm nào</div>
                    ) : (
                      reports.map(report => (
                        <div key={report.id} className="p-6 hover:bg-stone-50/50 transition-colors">
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <div className="flex items-center space-x-2 mb-1">
                                <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">Báo cáo bởi: {report.reporterName}</span>
                                <span className="text-[10px] text-stone-400">{new Date(report.createdAt).toLocaleString()}</span>
                              </div>
                              <p className="text-sm font-bold text-stone-800">Lý do: {report.reason}</p>
                            </div>
                            <div className="flex space-x-2">
                              <button 
                                onClick={() => handleModeratePost(report.postId, 'delete')}
                                className="px-3 py-1.5 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-700 transition-colors"
                              >
                                Xóa bài viết
                              </button>
                              <button 
                                onClick={() => handleDismissReport(report.id)}
                                className="px-3 py-1.5 bg-stone-100 text-stone-600 text-xs font-bold rounded-lg hover:bg-stone-200 transition-colors"
                              >
                                Bỏ qua
                              </button>
                            </div>
                          </div>
                          <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                            <p className="text-[10px] text-stone-400 font-bold uppercase mb-2">Nội dung bài viết (Tác giả: {report.authorName})</p>
                            <p className="text-sm text-stone-600 italic line-clamp-3">"{report.postContent}"</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Stats */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl shadow-sm border border-stone-200 p-6">
            <div className="flex items-center space-x-2 mb-6">
              <BarChart3 size={20} className="text-indigo-600" />
              <h3 className="font-bold text-stone-800">Người dùng tích cực</h3>
            </div>
            <div className="space-y-4">
              {stats.topUsers.map((u, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-stone-100 overflow-hidden">
                      {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : <Users size={16} className="m-2 text-stone-400" />}
                    </div>
                    <span className="text-sm font-medium text-stone-700">{u.name}</span>
                  </div>
                  <div className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg">
                    {u.activityCount} tương tác
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-indigo-600 rounded-3xl p-6 text-white shadow-lg shadow-indigo-200">
            <h3 className="font-bold mb-2">Mẹo quản trị</h3>
            <p className="text-indigo-100 text-sm leading-relaxed">
              Bạn có thể khóa tài khoản nhân viên thay vì xóa để giữ lại lịch sử công việc và dữ liệu của họ trong hệ thống.
            </p>
          </div>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {isUserModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl">
              <h2 className="text-xl font-bold mb-6">Thêm nhân viên mới</h2>
              <form onSubmit={handleAddUser} className="space-y-4">
                <input type="text" placeholder="Họ tên" value={newUser.name} onChange={(e) => setNewUser({...newUser, name: e.target.value})} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                <input type="email" placeholder="Email công ty" value={newUser.email} onChange={(e) => setNewUser({...newUser, email: e.target.value})} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                <input type="password" placeholder="Mật khẩu" value={newUser.password} onChange={(e) => setNewUser({...newUser, password: e.target.value})} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                <div className="grid grid-cols-2 gap-4">
                  <select value={newUser.department} onChange={(e) => setNewUser({...newUser, department: e.target.value})} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="">Chọn phòng ban</option>
                    {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </select>
                  <select value={newUser.position} onChange={(e) => setNewUser({...newUser, position: e.target.value})} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="">Chọn chức vụ</option>
                    {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-1">
                  <select value={newUser.role} onChange={(e) => setNewUser({...newUser, role: e.target.value as any})} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="employee">Employee</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="flex space-x-3 pt-4">
                  <button type="button" onClick={() => setIsUserModalOpen(false)} className="flex-1 px-4 py-2 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors">Hủy</button>
                  <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors">Thêm ngay</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isGroupModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl">
              <h2 className="text-xl font-bold mb-6">Tạo nhóm mới</h2>
              <form onSubmit={handleCreateGroup} className="space-y-4">
                <input type="text" placeholder="Tên nhóm" value={newGroup.name} onChange={(e) => setNewGroup({...newGroup, name: e.target.value})} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                <textarea placeholder="Mô tả" value={newGroup.description} onChange={(e) => setNewGroup({...newGroup, description: e.target.value})} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 min-h-[100px] resize-none" required />
                <div className="flex space-x-3 pt-4">
                  <button type="button" onClick={() => setIsGroupModalOpen(false)} className="flex-1 px-4 py-2 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors">Hủy</button>
                  <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors">Tạo ngay</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isDeptModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl">
              <h2 className="text-xl font-bold mb-6">Thêm phòng ban mới</h2>
              <form onSubmit={handleAddDept} className="space-y-4">
                <input type="text" placeholder="Tên phòng ban" value={newDeptName} onChange={(e) => setNewDeptName(e.target.value)} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                <div className="flex space-x-3 pt-4">
                  <button type="button" onClick={() => setIsDeptModalOpen(false)} className="flex-1 px-4 py-2 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors">Hủy</button>
                  <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors">Thêm ngay</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isTransferModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl">
              <h2 className="text-xl font-bold mb-6">Thêm nhân viên vào {selectedDept?.name}</h2>
              <div className="space-y-4">
                <p className="text-sm text-stone-500">Chọn nhân viên để chuyển vào phòng ban này:</p>
                <div className="max-h-[300px] overflow-y-auto space-y-2 pr-2">
                  {users.filter(u => u.department !== selectedDept?.name).map(u => (
                    <button 
                      key={u.id}
                      onClick={() => handleTransferUser(u.id, selectedDept?.name || '')}
                      className="w-full flex items-center justify-between p-3 rounded-xl border border-stone-100 hover:bg-stone-50 transition-colors text-left"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-stone-100 overflow-hidden">
                          {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : <Users size={16} className="m-2 text-stone-400" />}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-stone-800">{u.name}</p>
                          <p className="text-xs text-stone-500">{u.department || 'Chưa có phòng ban'}</p>
                        </div>
                      </div>
                      <Plus size={18} className="text-indigo-600" />
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => setIsTransferModalOpen(false)}
                  className="w-full px-4 py-2 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors mt-4"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {confirmAction && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl text-center"
            >
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${confirmAction.type === 'delete' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                <Trash2 size={32} />
              </div>
              <h3 className="text-xl font-bold text-stone-800 mb-2">Xác nhận hành động</h3>
              <p className="text-stone-500 mb-6">{confirmAction.message}</p>
              <div className="flex space-x-3">
                <button 
                  onClick={() => setConfirmAction(null)}
                  className="flex-1 px-4 py-2 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors"
                >
                  Hủy
                </button>
                <button 
                  onClick={confirmAction.onConfirm}
                  className={`flex-1 px-4 py-2 text-white rounded-xl font-semibold transition-colors ${confirmAction.type === 'delete' ? 'bg-red-600 hover:bg-red-700' : 'bg-orange-600 hover:bg-orange-700'}`}
                >
                  Xác nhận
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Admin;
