import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Event, EventParticipant, User } from '../types';
import { 
    MapPin, 
    Clock, 
    Users, 
    Plus, 
    ChevronRight, 
    X, 
    CheckCircle2, 
    AlertCircle,
    CalendarDays,
    MoreVertical,
    Trash2,
    Search,
    Filter,
    ChevronLeft,
    LayoutGrid,
    List,
    UserPlus,
    Check
  } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths,
  parseISO
} from 'date-fns';
import { vi } from 'date-fns/locale';

import { eventsAPI, usersAPI } from '../services/api';

const Events: React.FC = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [participants, setParticipants] = useState<EventParticipant[]>([]);
  const [isParticipantsModalOpen, setIsParticipantsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past' | 'my'>('all');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Form state
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    location: '',
    startTime: '',
    endTime: '',
    category: 'Meeting',
    invitedUserIds: [] as number[]
  });

  const fetchEvents = async () => {
    try {
      const data: any = await eventsAPI.getAll();
      setEvents(Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []));
    } catch (error) {
      console.error('Failed to fetch events:', error);
      setEvents([]);
    }
  };

  const fetchUsers = async () => {
    try {
      const data: any = await usersAPI.getAll();
      const users: User[] = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []);
      setAllUsers(users.filter((u: User) => u.id !== user?.id));
    } catch (error) {
      console.error('Failed to fetch users:', error);
      setAllUsers([]);
    }
  };

  useEffect(() => {
    fetchEvents();
    fetchUsers();
  }, [user?.id]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res: any = await eventsAPI.create({ ...newEvent });
      if (res.success) {
        setIsCreateModalOpen(false);
        setNewEvent({
          title: '',
          description: '',
          location: '',
          startTime: '',
          endTime: '',
          category: 'Meeting',
          invitedUserIds: []
        });
        fetchEvents();
      }
    } catch (error) {
      console.error('Failed to create event:', error);
    }
  };

  const handleJoinEvent = async (eventId: number) => {
    try {
      const res: any = await eventsAPI.join(eventId, 'going');
      if (res.success) {
        fetchEvents();
      }
    } catch (error) {
      console.error('Failed to join event:', error);
    }
  };

  const handleLeaveEvent = async (eventId: number) => {
    try {
      const res: any = await eventsAPI.leave(eventId);
      if (res.success) {
        fetchEvents();
      }
    } catch (error) {
      console.error('Failed to leave event:', error);
    }
  };

  const viewParticipants = async (event: Event) => {
    setSelectedEvent(event);
    try {
      const data: any = await eventsAPI.getParticipants(event.id);
      setParticipants(Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []));
      setIsParticipantsModalOpen(true);
    } catch (error) {
      console.error('Failed to fetch participants:', error);
    }
  };

  const handleDeleteEvent = async (eventId: number) => {
    try {
      const res: any = await eventsAPI.delete(eventId);
      if (res.success) {
        fetchEvents();
      }
    } catch (error) {
      console.error('Failed to delete event:', error);
    }
  };

  const toggleInvitedUser = (userId: number) => {
    setNewEvent(prev => ({
      ...prev,
      invitedUserIds: prev.invitedUserIds.includes(userId)
        ? prev.invitedUserIds.filter(id => id !== userId)
        : [...prev.invitedUserIds, userId]
    }));
  };

  const filteredEvents = events.filter(e => {
    const matchesSearch = e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         e.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    const now = new Date();
    const eventDate = new Date(e.startTime);
    
    if (filter === 'upcoming') return matchesSearch && eventDate >= now;
    if (filter === 'past') return matchesSearch && eventDate < now;
    if (filter === 'my') return matchesSearch && (e.createdBy === user?.id || !!e.userStatus);
    return matchesSearch;
  });

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('vi-VN', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getDay = (dateStr: string) => new Date(dateStr).getDate();
  const getMonth = (dateStr: string) => new Date(dateStr).toLocaleString('vi-VN', { month: 'short' });

  // Calendar Logic
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const getEventsForDay = (day: Date) => {
    return events.filter(e => isSameDay(parseISO(e.startTime), day));
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Lịch làm việc & Sự kiện</h1>
          <p className="text-stone-500">Quản lý lịch họp, sự kiện và công việc cá nhân</p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="bg-white p-1 rounded-xl border border-stone-200 flex items-center">
            <button 
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-indigo-50 text-indigo-600' : 'text-stone-400 hover:text-stone-600'}`}
              title="Dạng danh sách"
            >
              <List size={20} />
            </button>
            <button 
              onClick={() => setViewMode('calendar')}
              className={`p-2 rounded-lg transition-all ${viewMode === 'calendar' ? 'bg-indigo-50 text-indigo-600' : 'text-stone-400 hover:text-stone-600'}`}
              title="Dạng lịch"
            >
              <LayoutGrid size={20} />
            </button>
          </div>
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center justify-center space-x-2 transition-all shadow-md active:scale-95"
          >
            <Plus size={20} />
            <span>Tạo lịch mới</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-stone-100">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
          <input 
            type="text" 
            placeholder="Tìm kiếm sự kiện, lịch họp..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-stone-50 border border-stone-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="flex items-center space-x-1 bg-stone-100 p-1 rounded-xl w-full md:w-auto">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'upcoming', label: 'Sắp tới' },
            { id: 'past', label: 'Đã qua' },
            { id: 'my', label: 'Của tôi' }
          ].map(f => (
            <button 
              key={f.id}
              onClick={() => setFilter(f.id as any)}
              className={`flex-1 md:flex-none px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${filter === f.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredEvents.map((event) => (
            <motion.div 
              key={event.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl p-6 shadow-sm border border-stone-200 hover:shadow-md transition-all flex flex-col md:flex-row gap-6 group"
            >
              <div className="flex flex-col items-center justify-center w-20 h-20 bg-indigo-50 text-indigo-600 rounded-2xl shrink-0">
                <span className="text-2xl font-bold leading-none">{getDay(event.startTime)}</span>
                <span className="text-xs font-bold uppercase tracking-wider">{getMonth(event.startTime)}</span>
              </div>

              <div className="flex-1 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md mb-1 ${
                      event.category === 'Meeting' ? 'bg-orange-100 text-orange-600' : 'bg-stone-100 text-stone-500'
                    }`}>
                      {event.category === 'Meeting' ? 'Lịch họp' : event.category}
                    </span>
                    <h3 className="text-lg font-bold text-stone-800 group-hover:text-indigo-600 transition-colors">{event.title}</h3>
                  </div>
                  {(user?.role === 'admin' || event.createdBy === user?.id) && (
                    <button 
                      onClick={() => handleDeleteEvent(event.id)}
                      className="p-2 text-stone-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>

                <p className="text-sm text-stone-500 line-clamp-2">{event.description}</p>

                <div className="space-y-2">
                  <div className="flex items-center text-sm text-stone-500">
                    <Clock size={16} className="mr-2 text-stone-400" />
                    <span>{formatDate(event.startTime)}</span>
                  </div>
                  <div className="flex items-center text-sm text-stone-500">
                    <MapPin size={16} className="mr-2 text-stone-400" />
                    <span>{event.location}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-stone-50">
                  <button 
                    onClick={() => viewParticipants(event)}
                    className="flex items-center space-x-2 text-xs font-bold text-stone-400 hover:text-indigo-600 transition-colors"
                  >
                    <Users size={16} />
                    <span>{event.participantCount} người tham gia</span>
                  </button>

                  <div className="flex items-center space-x-2">
                    {event.userStatus === 'invited' ? (
                      <>
                        <button 
                          onClick={() => handleJoinEvent(event.id)}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-sm active:scale-95"
                        >
                          Chấp nhận
                        </button>
                        <button 
                          onClick={() => handleLeaveEvent(event.id)}
                          className="px-4 py-2 bg-stone-100 text-stone-600 rounded-xl text-sm font-bold hover:bg-stone-200 transition-all active:scale-95"
                        >
                          Từ chối
                        </button>
                      </>
                    ) : event.userStatus === 'going' ? (
                      <button 
                        onClick={() => handleLeaveEvent(event.id)}
                        className="flex items-center space-x-1 px-4 py-2 bg-green-50 text-green-600 rounded-xl text-sm font-bold hover:bg-red-50 hover:text-red-600 transition-all group/btn"
                      >
                        <CheckCircle2 size={16} className="group-hover/btn:hidden" />
                        <X size={16} className="hidden group-hover/btn:block" />
                        <span className="group-hover/btn:hidden">Đã tham gia</span>
                        <span className="hidden group-hover/btn:block">Hủy tham gia</span>
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleJoinEvent(event.id)}
                        className="px-6 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-sm active:scale-95"
                      >
                        Tham gia
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
          <div className="p-6 border-b border-stone-100 flex items-center justify-between">
            <h2 className="text-xl font-bold text-stone-800">
              {format(currentMonth, 'MMMM yyyy', { locale: vi })}
            </h2>
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="p-2 hover:bg-stone-50 rounded-xl transition-colors text-stone-500"
              >
                <ChevronLeft size={20} />
              </button>
              <button 
                onClick={() => setCurrentMonth(new Date())}
                className="px-4 py-1.5 text-xs font-bold text-stone-500 hover:bg-stone-50 rounded-lg transition-colors border border-stone-200"
              >
                Hôm nay
              </button>
              <button 
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="p-2 hover:bg-stone-50 rounded-xl transition-colors text-stone-500"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-7 bg-stone-50 border-b border-stone-100">
            {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(day => (
              <div key={day} className="py-3 text-center text-[10px] font-bold text-stone-400 uppercase tracking-widest">
                {day}
              </div>
            ))}
          </div>
          
          <div className="grid grid-cols-7">
            {calendarDays.map((day, i) => {
              const dayEvents = getEventsForDay(day);
              const isToday = isSameDay(day, new Date());
              const isCurrentMonth = isSameMonth(day, monthStart);
              
              return (
                <div 
                  key={i} 
                  className={`min-h-[120px] p-2 border-r border-b border-stone-50 transition-colors ${!isCurrentMonth ? 'bg-stone-50/50' : 'bg-white'}`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full ${
                      isToday ? 'bg-indigo-600 text-white' : isCurrentMonth ? 'text-stone-800' : 'text-stone-300'
                    }`}>
                      {format(day, 'd')}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map(e => (
                      <div 
                        key={e.id}
                        onClick={() => {
                          setSelectedEvent(e);
                          viewParticipants(e);
                        }}
                        className={`text-[9px] font-bold px-2 py-1 rounded-md truncate cursor-pointer transition-all hover:scale-[1.02] ${
                          e.category === 'Meeting' ? 'bg-orange-50 text-orange-600 border border-orange-100' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                        }`}
                      >
                        {format(parseISO(e.startTime), 'HH:mm')} {e.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-[9px] font-bold text-stone-400 pl-2">
                        + {dayEvents.length - 3} thêm...
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create Modal */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-2xl rounded-3xl p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Tạo lịch làm việc / họp mới</h2>
                <button onClick={() => setIsCreateModalOpen(false)} className="p-2 hover:bg-stone-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleCreateEvent} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-stone-700 mb-1">Tiêu đề</label>
                      <input 
                        type="text" 
                        value={newEvent.title}
                        onChange={(e) => setNewEvent({...newEvent, title: e.target.value})}
                        className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Ví dụ: Họp dự án Website"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-stone-700 mb-1">Mô tả</label>
                      <textarea 
                        value={newEvent.description}
                        onChange={(e) => setNewEvent({...newEvent, description: e.target.value})}
                        className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 min-h-[100px] resize-none"
                        placeholder="Nội dung chi tiết..."
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-stone-700 mb-1">Địa điểm</label>
                        <input 
                          type="text" 
                          value={newEvent.location}
                          onChange={(e) => setNewEvent({...newEvent, location: e.target.value})}
                          className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                          placeholder="Phòng họp / Online"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-stone-700 mb-1">Loại lịch</label>
                        <select 
                          value={newEvent.category}
                          onChange={(e) => setNewEvent({...newEvent, category: e.target.value})}
                          className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="Meeting">Lịch họp</option>
                          <option value="Workshop">Workshop</option>
                          <option value="Training">Đào tạo</option>
                          <option value="General">Sự kiện chung</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-stone-700 mb-1">Thời gian bắt đầu</label>
                        <input 
                          type="datetime-local" 
                          value={newEvent.startTime}
                          onChange={(e) => setNewEvent({...newEvent, startTime: e.target.value})}
                          className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-stone-700 mb-1">Thời gian kết thúc</label>
                        <input 
                          type="datetime-local" 
                          value={newEvent.endTime}
                          onChange={(e) => setNewEvent({...newEvent, endTime: e.target.value})}
                          className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="block text-sm font-semibold text-stone-700 mb-1 flex items-center">
                      <UserPlus size={16} className="mr-2" />
                      Mời người tham gia
                    </label>
                    <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 max-h-[300px] overflow-y-auto space-y-2">
                      {allUsers.map(u => (
                        <div 
                          key={u.id}
                          onClick={() => toggleInvitedUser(u.id)}
                          className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all ${
                            newEvent.invitedUserIds.includes(u.id) ? 'bg-indigo-50 border border-indigo-100' : 'hover:bg-white border border-transparent'
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-stone-200 overflow-hidden">
                              {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : <Users size={16} className="m-2 text-stone-400" />}
                            </div>
                            <div>
                              <p className="text-xs font-bold text-stone-800">{u.name}</p>
                              <p className="text-[10px] text-stone-400">{u.position}</p>
                            </div>
                          </div>
                          {newEvent.invitedUserIds.includes(u.id) && (
                            <div className="bg-indigo-600 text-white rounded-full p-1">
                              <Check size={10} />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-stone-400 italic">
                      * Những người được mời sẽ nhận được thông báo ngay lập tức.
                    </p>
                  </div>
                </div>

                <div className="flex space-x-3 pt-4 border-t border-stone-100">
                  <button 
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="flex-1 px-4 py-3 border border-stone-200 rounded-xl font-semibold hover:bg-stone-50 transition-colors"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors shadow-md"
                  >
                    Tạo và Gửi lời mời
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* Participants Modal */}
        {isParticipantsModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-xl font-bold">Chi tiết & Người tham gia</h2>
                  <p className="text-xs text-stone-500">{selectedEvent?.title}</p>
                </div>
                <button onClick={() => setIsParticipantsModalOpen(false)} className="p-2 hover:bg-stone-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="mb-6 p-4 bg-stone-50 rounded-2xl border border-stone-100 space-y-2">
                <div className="flex items-center text-xs text-stone-500">
                  <Clock size={14} className="mr-2" />
                  <span>{selectedEvent && formatDate(selectedEvent.startTime)}</span>
                </div>
                <div className="flex items-center text-xs text-stone-500">
                  <MapPin size={14} className="mr-2" />
                  <span>{selectedEvent?.location}</span>
                </div>
                <p className="text-xs text-stone-600 mt-2 italic">{selectedEvent?.description}</p>
              </div>

              <h3 className="text-sm font-bold text-stone-800 mb-3">Danh sách tham gia ({participants.length})</h3>
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                {participants.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-2xl bg-stone-50 border border-stone-100">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-stone-200 overflow-hidden">
                        {p.avatar ? <img src={p.avatar} className="w-full h-full object-cover" /> : <Users size={20} className="m-2.5 text-stone-400" />}
                      </div>
                      <div>
                        <p className="font-bold text-sm text-stone-800">{p.name}</p>
                        <p className="text-[10px] text-stone-400 uppercase tracking-wider">
                          {p.status === 'invited' ? 'Được mời' : 'Đã tham gia'}
                        </p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded-lg ${
                      p.status === 'invited' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'
                    }`}>
                      {p.status === 'invited' ? 'Chờ xác nhận' : 'Đã xác nhận'}
                    </span>
                  </div>
                ))}
                {participants.length === 0 && (
                  <div className="py-12 text-center">
                    <Users size={32} className="mx-auto text-stone-200 mb-2" />
                    <p className="text-stone-400 text-sm">Chưa có người tham gia nào</p>
                  </div>
                )}
              </div>
              
              <button 
                onClick={() => setIsParticipantsModalOpen(false)}
                className="w-full mt-6 px-4 py-2 bg-stone-100 text-stone-700 rounded-xl font-semibold hover:bg-stone-200 transition-colors"
              >
                Đóng
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Events;
