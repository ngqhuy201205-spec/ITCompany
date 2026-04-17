import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Group, User } from '../types';
import { Users, Plus, Search, ChevronRight, Settings, X, UserPlus, Shield, Trash2, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';

interface GroupMember extends Omit<User, 'role'> {
  role: 'manager' | 'member';
}

import { groupsAPI, usersAPI } from '../services/api';

const Groups: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  
  const [managingGroupId, setManagingGroupId] = useState<number | null>(null);
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<number | null>(null);

  const fetchGroups = async () => {
    try {
      const data: any = await groupsAPI.getAll();
      setGroups(Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []));
    } catch (error) {
      console.error('Failed to fetch groups:', error);
      setGroups([]);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const data: any = await usersAPI.getAll();
      setAllUsers(Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []));
    } catch (error) {
      console.error('Failed to fetch users:', error);
      setAllUsers([]);
    }
  };

  useEffect(() => {
    fetchGroups();
    fetchAllUsers();
  }, [user]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await groupsAPI.create({ name: newGroupName, description: newGroupDesc });
      setNewGroupName('');
      setNewGroupDesc('');
      setIsCreateModalOpen(false);
      fetchGroups();
    } catch (error) {
      console.error('Failed to create group:', error);
    }
  };

  const handleJoinGroup = async (groupId: number) => {
    try {
      await groupsAPI.joinGroup(groupId.toString());
      fetchGroups();
    } catch (error) {
      console.error('Failed to join group:', error);
    }
  };

  const openManageModal = async (groupId: number) => {
    setManagingGroupId(groupId);
    try {
      const data: any = await groupsAPI.getMembers(groupId);
      setGroupMembers(Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []));
      setIsManageModalOpen(true);
    } catch (error) {
      console.error('Failed to fetch group members:', error);
    }
  };

  const handleAddMember = async (userId: number) => {
    if (!managingGroupId) return;
    try {
      await groupsAPI.addMember(managingGroupId.toString(), userId.toString());
      const data: any = await groupsAPI.getMembers(managingGroupId);
      setGroupMembers(Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []));
      fetchGroups();
    } catch (error) {
      console.error('Failed to add member:', error);
    }
  };

  const handleRemoveMember = async (userId: number) => {
    if (!managingGroupId) return;
    try {
      await groupsAPI.removeMember(managingGroupId.toString(), userId.toString());
      const data: any = await groupsAPI.getMembers(managingGroupId);
      setGroupMembers(Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []));
      fetchGroups();
    } catch (error) {
      console.error('Failed to remove member:', error);
    }
  };

  const handleUpdateRole = async (userId: number, newRole: 'manager' | 'member') => {
    if (!managingGroupId) return;
    try {
      await groupsAPI.updateMemberRole(managingGroupId, userId, newRole);
      const data: any = await groupsAPI.getMembers(managingGroupId);
      setGroupMembers(Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []));
    } catch (error) {
      console.error('Failed to update member role:', error);
    }
  };

  const handleDeleteGroup = async (groupId: number) => {
    try {
      await groupsAPI.delete(groupId.toString());
      setConfirmDeleteGroupId(null);
      fetchGroups();
      setIsManageModalOpen(false);
    } catch (error) {
      console.error('Failed to delete group:', error);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Phòng ban & Nhóm</h1>
          <p className="text-stone-500">Tham gia các nhóm làm việc và dự án</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'manager') && (
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-xl font-semibold flex items-center space-x-2 transition-all shadow-md active:scale-95"
          >
            <Plus size={20} />
            <span>Tạo nhóm mới</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {groups.map((group) => {
          const isManager = groupMembers.some(m => m.id === user?.id && m.role === 'manager') || user?.role === 'admin';
          // Note: groupMembers state is only for the currently managing group, 
          // but we can check isMember from the group object itself.
          
          return (
            <motion.div 
              key={group.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-3xl p-6 shadow-sm border border-stone-200 hover:shadow-md transition-shadow flex flex-col"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
                  <Users size={24} />
                </div>
                {(user?.role === 'admin' || group.isMember) && (
                  <button 
                    onClick={() => openManageModal(group.id)}
                    className="p-2 text-stone-400 hover:bg-stone-50 rounded-xl transition-colors"
                  >
                    <Settings size={20} />
                  </button>
                )}
              </div>
              <h3 className="text-lg font-bold text-stone-800 mb-2">{group.name}</h3>
              <p className="text-sm text-stone-500 mb-6 flex-1">{group.description}</p>
              
              <div className="flex items-center justify-between pt-4 border-t border-stone-50">
                <span className="text-xs font-medium text-stone-400 uppercase tracking-wider">{group.memberCount} thành viên</span>
                <div className="flex items-center space-x-4">
                  {group.isMember ? (
                    <>
                      <button 
                        onClick={() => navigate('/documents', { state: { groupId: group.id, groupName: group.name } })}
                        className="text-stone-500 font-bold text-sm flex items-center space-x-1 hover:text-indigo-600 transition-colors"
                      >
                        <FileText size={16} />
                        <span>Tài liệu</span>
                      </button>
                      <button 
                        onClick={() => navigate('/', { state: { groupId: group.id, groupName: group.name } })}
                        className="text-indigo-600 font-bold text-sm flex items-center space-x-1 hover:underline"
                      >
                        <span>Truy cập</span>
                        <ChevronRight size={16} />
                      </button>
                    </>
                  ) : (
                    <button 
                      onClick={() => handleJoinGroup(group.id)}
                      className="bg-stone-100 hover:bg-stone-200 text-stone-700 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors"
                    >
                      Tham gia
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Create Modal */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl"
            >
              <h2 className="text-xl font-bold mb-6">Tạo nhóm mới</h2>
              <form onSubmit={handleCreateGroup} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1">Tên nhóm</label>
                  <input 
                    type="text" 
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Ví dụ: Marketing Team"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1">Mô tả</label>
                  <textarea 
                    value={newGroupDesc}
                    onChange={(e) => setNewGroupDesc(e.target.value)}
                    className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 min-h-[100px] resize-none"
                    placeholder="Mô tả mục đích của nhóm..."
                    required
                  />
                </div>
                <div className="flex space-x-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="flex-1 px-4 py-2 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
                  >
                    Tạo ngay
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Manage Modal */}
      <AnimatePresence>
        {isManageModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-2xl rounded-3xl p-8 shadow-2xl max-h-[90vh] overflow-hidden flex flex-col"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Quản lý nhóm: {groups.find(g => g.id === managingGroupId)?.name}</h2>
                <button onClick={() => setIsManageModalOpen(false)} className="p-2 hover:bg-stone-100 rounded-full">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-6 pr-2">
                {/* Members List */}
                <div>
                  <h3 className="text-sm font-bold text-stone-400 uppercase tracking-wider mb-4">Thành viên ({groupMembers.length})</h3>
                  <div className="space-y-3">
                    {groupMembers.map(member => (
                      <div key={member.id} className="flex items-center justify-between p-3 bg-stone-50 rounded-2xl">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-stone-200 rounded-xl overflow-hidden">
                            {member.avatar ? (
                              <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-stone-500">
                                <Users size={20} />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-stone-800">{member.name}</p>
                            <p className="text-xs text-stone-500">{member.position || 'Nhân viên'}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${member.role === 'manager' ? 'bg-amber-100 text-amber-600' : 'bg-stone-200 text-stone-600'}`}>
                            {member.role === 'manager' ? 'Quản lý' : 'Thành viên'}
                          </span>
                          {(user?.role === 'admin' || groupMembers.find(m => m.id === user?.id)?.role === 'manager') && member.id !== user?.id && (
                            <div className="flex items-center space-x-1">
                              <button 
                                onClick={() => handleUpdateRole(member.id, member.role === 'manager' ? 'member' : 'manager')}
                                className="p-1.5 text-stone-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                title="Thay đổi quyền"
                              >
                                <Shield size={16} />
                              </button>
                              <button 
                                onClick={() => handleRemoveMember(member.id)}
                                className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Xóa khỏi nhóm"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add Members */}
                {(user?.role === 'admin' || groupMembers.find(m => m.id === user?.id)?.role === 'manager') && (
                  <div>
                    <h3 className="text-sm font-bold text-stone-400 uppercase tracking-wider mb-4">Thêm thành viên</h3>
                    <div className="space-y-2 max-h-[200px] overflow-y-auto">
                      {allUsers.filter(u => !groupMembers.some(m => m.id === u.id)).map(u => (
                        <div key={u.id} className="flex items-center justify-between p-2 hover:bg-stone-50 rounded-xl transition-colors">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-stone-200 rounded-lg overflow-hidden">
                              {u.avatar && <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />}
                            </div>
                            <p className="text-sm font-semibold">{u.name}</p>
                          </div>
                          <button 
                            onClick={() => handleAddMember(u.id)}
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <UserPlus size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {user?.role === 'admin' && (
                <div className="pt-6 border-t border-stone-100 mt-6">
                  <button 
                    onClick={() => setConfirmDeleteGroupId(managingGroupId)}
                    className="w-full py-3 text-red-600 font-bold hover:bg-red-50 rounded-2xl transition-colors flex items-center justify-center space-x-2"
                  >
                    <Trash2 size={20} />
                    <span>Xóa toàn bộ nhóm</span>
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmDeleteGroupId && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl text-center"
            >
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 size={32} />
              </div>
              <h3 className="text-xl font-bold text-stone-800 mb-2">Xóa nhóm?</h3>
              <p className="text-stone-500 mb-6">Tất cả bài viết và dữ liệu trong nhóm sẽ bị xóa vĩnh viễn. Bạn có chắc chắn?</p>
              <div className="flex space-x-3">
                <button 
                  onClick={() => setConfirmDeleteGroupId(null)}
                  className="flex-1 px-4 py-2 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors"
                >
                  Hủy
                </button>
                <button 
                  onClick={() => handleDeleteGroup(confirmDeleteGroupId)}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-colors"
                >
                  Xóa ngay
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Groups;

