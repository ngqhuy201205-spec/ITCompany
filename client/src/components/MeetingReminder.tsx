import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Event } from '../types';
import { Bell, X, Clock, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';

import { eventsAPI } from '../services/api';

const MeetingReminder: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [upcomingMeeting, setUpcomingMeeting] = useState<Event | null>(null);
  const [dismissedIds, setDismissedIds] = useState<number[]>([]);

  useEffect(() => {
    if (!user) return;

    const checkMeetings = async () => {
      try {
        const data: any = await eventsAPI.getAll();
        const events: Event[] = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []);
        
        const now = new Date();
        const fifteenMinutesFromNow = new Date(now.getTime() + 15 * 60 * 1000);

        const soon = events.find(e => {
          const startTime = new Date(e.startTime);
          return (
            e.category === 'Meeting' &&
            (!!e.userStatus || e.createdBy === user.id) &&
            startTime > now &&
            startTime <= fifteenMinutesFromNow &&
            !dismissedIds.includes(e.id)
          );
        });

        setUpcomingMeeting(soon || null);
      } catch (error) {
        console.error('Failed to check meetings:', error);
      }
    };

    const interval = setInterval(checkMeetings, 60000); // Check every minute
    checkMeetings();

    return () => clearInterval(interval);
  }, [user, dismissedIds]);

  const handleDismiss = () => {
    if (upcomingMeeting) {
      setDismissedIds(prev => [...prev, upcomingMeeting.id]);
      setUpcomingMeeting(null);
    }
  };

  return (
    <AnimatePresence>
      {upcomingMeeting && (
        <motion.div 
          initial={{ opacity: 0, x: 100, y: 0 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={{ opacity: 0, x: 100 }}
          className="fixed bottom-6 right-6 z-[100] w-80 bg-white rounded-2xl shadow-2xl border border-orange-100 overflow-hidden"
        >
          <div className="bg-orange-500 px-4 py-2 flex items-center justify-between text-white">
            <div className="flex items-center space-x-2">
              <Bell size={16} className="animate-bounce" />
              <span className="text-xs font-bold uppercase tracking-wider">Nhắc lịch họp</span>
            </div>
            <button onClick={handleDismiss} className="hover:bg-white/20 rounded-full p-1 transition-colors">
              <X size={16} />
            </button>
          </div>
          <div className="p-4 space-y-3">
            <h4 className="font-bold text-stone-800 leading-tight">{upcomingMeeting.title}</h4>
            <div className="space-y-1">
              <div className="flex items-center text-xs text-stone-500">
                <Clock size={14} className="mr-2 text-orange-500" />
                <span>Bắt đầu lúc: {new Date(upcomingMeeting.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div className="flex items-center text-xs text-stone-500">
                <MapPin size={14} className="mr-2 text-orange-500" />
                <span>Địa điểm: {upcomingMeeting.location}</span>
              </div>
            </div>
            <button 
              onClick={() => {
                navigate('/events');
                handleDismiss();
              }}
              className="w-full py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold transition-all"
            >
              Xem chi tiết
            </button>
          </div>
          <div className="h-1 bg-orange-500/20 w-full">
            <motion.div 
              initial={{ width: "100%" }}
              animate={{ width: "0%" }}
              transition={{ duration: 15, ease: "linear" }}
              className="h-full bg-orange-500"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default MeetingReminder;
