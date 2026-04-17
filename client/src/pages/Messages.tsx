import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Message, Group } from '../types';
import { io, Socket } from 'socket.io-client';
import { Send, User as UserIcon, Paperclip, Search, MessageSquare, Users, FileText, Download, X, Image as ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { messagesAPI, groupsAPI, usersAPI } from '../services/api';

const Messages: React.FC = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = async () => {
    try {
      const [usersData, groupsData]: any[] = await Promise.all([
        usersAPI.getAll(),
        groupsAPI.getAll()
      ]);
      
      const allUsers = Array.isArray(usersData.data) ? usersData.data : (Array.isArray(usersData) ? usersData : []);
      const allGroups = Array.isArray(groupsData.data) ? groupsData.data : (Array.isArray(groupsData) ? groupsData : []);

      setUsers(allUsers.filter((u: User) => u.id !== user?.id));
      setGroups(allGroups.filter((g: any) => g.isMember));
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  useEffect(() => {
    fetchData();

    socketRef.current = io();
    socketRef.current.emit('join', user?.id);

    socketRef.current.on('userStatusChanged', ({ userId, status }: { userId: number, status: 'online' | 'offline' }) => {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, status } : u));
      if (selectedUser?.id === userId) {
        setSelectedUser(prev => prev ? { ...prev, status } : null);
      }
    });

    socketRef.current.on('newMessage', (msg: Message) => {
      if (msg.groupId) {
        if (selectedGroup?.id === msg.groupId) {
          setMessages(prev => [...prev, msg]);
        }
      } else {
        if (
          (msg.senderId === selectedUser?.id && msg.receiverId === user?.id) ||
          (msg.senderId === user?.id && msg.receiverId === selectedUser?.id)
        ) {
          setMessages(prev => [...prev, msg]);
        }
      }
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, [user, selectedUser, selectedGroup]);

  useEffect(() => {
    if (selectedUser) {
      messagesAPI.getConversation(selectedUser.id.toString())
        .then((data: any) => {
          setMessages(Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []));
        })
        .catch(err => console.error('Failed to fetch conversation:', err));
      setSelectedGroup(null);
    }
  }, [selectedUser, user]);

  useEffect(() => {
    if (selectedGroup) {
      messagesAPI.getGroupMessages(selectedGroup.id.toString())
        .then((data: any) => {
          setMessages(Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []));
        })
        .catch(err => console.error('Failed to fetch group messages:', err));
      setSelectedUser(null);
      socketRef.current?.emit('joinGroup', selectedGroup.id);
    }
  }, [selectedGroup, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e?: React.FormEvent, fileData?: { url: string, name: string, type: string }) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() && !fileData) return;

    const msgData = {
      senderId: user?.id,
      receiverId: selectedUser?.id || null,
      groupId: selectedGroup?.id || null,
      content: newMessage,
      file: fileData?.url || null,
      fileName: fileData?.name || null,
      senderName: user?.name,
      senderAvatar: user?.avatar
    };

    socketRef.current?.emit('sendMessage', msgData);
    setNewMessage('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const data: any = await messagesAPI.uploadFile(formData);
      handleSendMessage(undefined, data);
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredGroups = groups.filter(g => 
    g.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-[calc(100vh-12rem)] flex bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
      {/* Sidebar */}
      <div className="w-80 border-r border-stone-100 flex flex-col">
        <div className="p-4 border-b border-stone-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={16} />
            <input
              type="text"
              placeholder="Tìm kiếm..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-stone-50 border border-stone-100 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {/* Groups Section */}
          {filteredGroups.length > 0 && (
            <div className="p-2">
              <h5 className="px-3 py-2 text-[10px] font-bold text-stone-400 uppercase tracking-wider">Nhóm làm việc</h5>
              {filteredGroups.map(g => (
                <button
                  key={`group-${g.id}`}
                  onClick={() => setSelectedGroup(g)}
                  className={`w-full p-3 flex items-center space-x-3 hover:bg-stone-50 rounded-2xl transition-colors mb-1 ${selectedGroup?.id === g.id ? 'bg-indigo-50 text-indigo-600' : 'text-stone-600'}`}
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
                    <Users size={20} />
                  </div>
                  <div className="text-left flex-1 min-w-0">
                    <h4 className="font-bold text-sm truncate">{g.name}</h4>
                    <p className="text-[10px] opacity-70 truncate">{g.memberCount} thành viên</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Users Section */}
          <div className="p-2">
            <h5 className="px-3 py-2 text-[10px] font-bold text-stone-400 uppercase tracking-wider">Đồng nghiệp</h5>
            {filteredUsers.map(u => (
              <button
                key={`user-${u.id}`}
                onClick={() => setSelectedUser(u)}
                className={`w-full p-3 flex items-center space-x-3 hover:bg-stone-50 rounded-2xl transition-colors mb-1 ${selectedUser?.id === u.id ? 'bg-indigo-50 text-indigo-600' : 'text-stone-600'}`}
              >
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-full bg-stone-100 overflow-hidden border border-stone-100">
                    {u.avatar ? (
                      <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <UserIcon className="w-full h-full p-2 text-stone-400" />
                    )}
                  </div>
                  <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${u.status === 'online' ? 'bg-green-500' : 'bg-stone-300'}`} />
                </div>
                <div className="text-left flex-1 min-w-0">
                  <h4 className="font-bold text-sm truncate">{u.name}</h4>
                  <p className="text-[10px] opacity-70 truncate">{u.position}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chat Window */}
      <div className="flex-1 flex flex-col bg-stone-50/30">
        {(selectedUser || selectedGroup) ? (
          <>
            <div className="p-4 bg-white border-b border-stone-100 flex items-center justify-between shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 overflow-hidden">
                  {selectedUser ? (
                    selectedUser.avatar ? <img src={selectedUser.avatar} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <UserIcon size={20} />
                  ) : (
                    <Users size={20} />
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-stone-800">{selectedUser?.name || selectedGroup?.name}</h4>
                  <p className="text-[10px] text-stone-400">
                    {selectedUser ? (selectedUser.status === 'online' ? 'Đang hoạt động' : 'Ngoại tuyến') : `${selectedGroup?.memberCount} thành viên`}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((msg, idx) => {
                const isMe = msg.senderId === user?.id;
                return (
                  <div key={msg.id || idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    {!isMe && selectedGroup && (
                      <span className="text-[10px] font-bold text-stone-400 mb-1 ml-1">{msg.senderName}</span>
                    )}
                    <div className={`max-w-[70%] rounded-2xl p-3 shadow-sm ${
                      isMe ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white text-stone-800 rounded-tl-none border border-stone-100'
                    }`}>
                      {msg.content && <p className="text-sm whitespace-pre-wrap">{msg.content}</p>}
                      
                      {msg.file && (
                        <div className={`mt-2 p-2 rounded-xl flex items-center space-x-3 ${isMe ? 'bg-white/10' : 'bg-stone-50'}`}>
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isMe ? 'bg-white/20' : 'bg-indigo-100 text-indigo-600'}`}>
                            {msg.file.match(/\.(jpg|jpeg|png|gif)$/i) ? <ImageIcon size={16} /> : <FileText size={16} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium truncate">{msg.fileName}</p>
                          </div>
                          <a 
                            href={msg.file} 
                            download={msg.fileName}
                            className={`p-1.5 rounded-lg transition-colors ${isMe ? 'hover:bg-white/20' : 'hover:bg-stone-200'}`}
                          >
                            <Download size={14} />
                          </a>
                        </div>
                      )}

                      <span className={`text-[9px] mt-1 block ${isMe ? 'text-indigo-200' : 'text-stone-400'}`}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-stone-100">
              <div className="flex items-center space-x-3">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  className="hidden" 
                />
                <button 
                  type="button" 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="p-2 text-stone-400 hover:bg-stone-50 rounded-xl transition-colors disabled:opacity-50"
                >
                  <Paperclip size={20} />
                </button>
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Nhập tin nhắn..."
                    className="w-full bg-stone-50 border border-stone-100 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
                <button
                  type="submit"
                  disabled={(!newMessage.trim() && !uploading) || uploading}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-xl transition-all disabled:opacity-50 shadow-md shadow-indigo-200"
                >
                  <Send size={20} />
                </button>
              </div>
              {uploading && (
                <div className="mt-2 flex items-center space-x-2 text-[10px] text-stone-400">
                  <div className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  <span>Đang tải tệp lên...</span>
                </div>
              )}
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-stone-400">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-center"
            >
              <div className="w-24 h-24 bg-white rounded-3xl shadow-sm border border-stone-100 flex items-center justify-center mb-6">
                <MessageSquare size={40} className="text-indigo-600" />
              </div>
              <h3 className="text-lg font-bold text-stone-800 mb-2">Trò chuyện nội bộ</h3>
              <p className="max-w-xs text-center text-sm">Chọn một đồng nghiệp hoặc nhóm làm việc để bắt đầu trao đổi công việc.</p>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;
