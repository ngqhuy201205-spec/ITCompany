import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User } from '../types';
import { POSITIONS } from '../constants';
import { Camera, Mail, Phone, Briefcase, Building2, Edit2, Save, X } from 'lucide-react';
import { motion } from 'motion/react';

import { usersAPI } from '../services/api';

const Profile: React.FC = () => {
  const { id } = useParams();
  const { user: currentUser, updateUser } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({ name: '', phone: '', position: '', bio: '' });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  useEffect(() => {
    if (!id) return;
    usersAPI.getById(id)
      .then((res: any) => {
        if (res.success && res.user) {
          const userData = res.user;
          setUser(userData);
          setEditData({ 
            name: userData.name, 
            phone: userData.phone || '', 
            position: userData.position || '', 
            bio: userData.bio || '' 
          });
        }
      })
      .catch(err => console.error('Failed to fetch user profile:', err));
  }, [id]);

  const handleSave = async () => {
    if (!id) return;
    const formData = new FormData();
    formData.append('name', editData.name);
    formData.append('phone', editData.phone);
    formData.append('position', editData.position);
    formData.append('bio', editData.bio);
    if (avatarFile) formData.append('avatar', avatarFile);

    try {
      const res: any = await usersAPI.update(id, formData);
      if (res.success && res.user) {
        const updatedUser = res.user;
        setIsEditing(false);
        setUser(updatedUser);
        if (currentUser?.id === id) { // Fixed comparison (not Number(id) if id is string)
          updateUser(updatedUser);
        }
      }
    } catch (error) {
      console.error('Failed to update profile:', error);
    }
  };

  if (!user) return <div>Loading...</div>;

  const isOwnProfile = currentUser?.id === Number(id);

  return (
    <div className="max-w-4xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden"
      >
        {/* Cover Photo Placeholder */}
        <div className="h-48 bg-gradient-to-r from-indigo-500 to-purple-600" />
        
        <div className="px-8 pb-8">
          <div className="relative flex justify-between items-end -mt-16 mb-6">
            <div className="relative group">
              <div className="w-32 h-32 rounded-3xl bg-white p-1 shadow-xl overflow-hidden border-4 border-white">
                <div className="w-full h-full rounded-2xl bg-stone-100 overflow-hidden relative">
                  {avatarFile ? (
                    <img src={URL.createObjectURL(avatarFile)} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : user.avatar ? (
                    <img src={user.avatar} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-400">
                      <Camera size={32} />
                    </div>
                  )}
                  {isEditing && (
                    <label className="absolute inset-0 bg-black/40 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                      <Camera size={24} className="text-white" />
                      <input type="file" className="hidden" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)} />
                    </label>
                  )}
                </div>
              </div>
            </div>

            {isOwnProfile && (
              <div className="flex space-x-3">
                {isEditing ? (
                  <>
                    <button 
                      onClick={() => setIsEditing(false)}
                      className="px-6 py-2 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors flex items-center space-x-2"
                    >
                      <X size={18} />
                      <span>Hủy</span>
                    </button>
                    <button 
                      onClick={handleSave}
                      className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors flex items-center space-x-2"
                    >
                      <Save size={18} />
                      <span>Lưu thay đổi</span>
                    </button>
                  </>
                ) : (
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="px-6 py-2 bg-stone-100 text-stone-700 rounded-xl font-semibold hover:bg-stone-200 transition-colors flex items-center space-x-2"
                  >
                    <Edit2 size={18} />
                    <span>Chỉnh sửa hồ sơ</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
              <div>
                {isEditing ? (
                  <input 
                    type="text" 
                    value={editData.name}
                    onChange={(e) => setEditData({...editData, name: e.target.value})}
                    className="text-3xl font-bold text-stone-800 bg-stone-50 border border-stone-200 rounded-xl px-4 py-1 w-full outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                ) : (
                  <h1 className="text-3xl font-bold text-stone-800">{user.name}</h1>
                )}
                <p className="text-indigo-600 font-medium mt-1">{user.position || 'Chưa cập nhật chức vụ'} • {user.department}</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-stone-400 uppercase tracking-wider mb-3">Giới thiệu bản thân</h3>
                {isEditing ? (
                  <textarea 
                    value={editData.bio}
                    onChange={(e) => setEditData({...editData, bio: e.target.value})}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl p-4 min-h-[120px] outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                    placeholder="Viết vài dòng giới thiệu về bạn..."
                  />
                ) : (
                  <p className="text-stone-600 leading-relaxed whitespace-pre-wrap">
                    {user.bio || 'Chưa có thông tin giới thiệu.'}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-stone-50 rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-bold text-stone-400 uppercase tracking-wider">Thông tin liên hệ</h3>
                <div className="flex items-center space-x-3 text-stone-600">
                  <Mail size={18} className="text-stone-400" />
                  <span className="text-sm">{user.email}</span>
                </div>
                <div className="flex items-center space-x-3 text-stone-600">
                  <Phone size={18} className="text-stone-400" />
                  {isEditing ? (
                    <input 
                      type="text" 
                      value={editData.phone}
                      onChange={(e) => setEditData({...editData, phone: e.target.value})}
                      className="bg-white border border-stone-200 rounded-lg px-2 py-1 text-sm w-full outline-none"
                    />
                  ) : (
                    <span className="text-sm">{user.phone || 'Chưa cập nhật'}</span>
                  )}
                </div>
                <div className="flex items-center space-x-3 text-stone-600">
                  <Building2 size={18} className="text-stone-400" />
                  <span className="text-sm">{user.department}</span>
                </div>
                <div className="flex items-center space-x-3 text-stone-600">
                  <Briefcase size={18} className="text-stone-400" />
                  {isEditing ? (
                    <select 
                      value={editData.position}
                      onChange={(e) => setEditData({...editData, position: e.target.value})}
                      className="bg-white border border-stone-200 rounded-lg px-2 py-1 text-sm w-full outline-none"
                    >
                      <option value="">Chọn chức vụ</option>
                      {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  ) : (
                    <span className="text-sm">{user.position || 'Chưa cập nhật'}</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Profile;
