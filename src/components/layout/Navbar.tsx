import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Search, Menu, X, Zap } from 'lucide-react';
import { useAuthStore, useUIStore } from '@/stores';
import { Avatar, Badge } from '@/components/ui';
import { cn, getGreeting } from '@/utils/helpers';
import { useNavigate } from 'react-router-dom';

interface NavbarProps {
  onMenuClick: () => void;
  title?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ onMenuClick, title }) => {
  const { profile } = useAuthStore();
  const { searchOpen, setSearchOpen } = useUIStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-10 glass-card rounded-none border-0 border-b border-pink-100/50 dark:border-white/5 px-4 md:px-6 py-3 flex items-center gap-3 backdrop-blur-xl bg-white/70 dark:bg-gray-950/70">
      {/* Mobile Menu Button */}
      <button
        onClick={onMenuClick}
        className="md:hidden p-2 rounded-xl hover:bg-pink-50 dark:hover:bg-white/10 text-gray-500 transition-colors"
        aria-label="Menu"
      >
        <Menu size={20} />
      </button>

      {/* Title / Greeting */}
      <div className="flex-1 min-w-0">
        {title ? (
          <h1 className="font-display font-bold text-lg text-gray-800 dark:text-gray-100 truncate">{title}</h1>
        ) : (
          <div>
            <div className="font-display font-bold text-base text-gray-800 dark:text-gray-100">
              {getGreeting()}, {profile?.displayName?.split(' ')[0] || 'Student'} 👋
            </div>
            <div className="text-xs text-gray-400 hidden sm:block">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </div>
          </div>
        )}
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        {/* Search */}
        <button
          onClick={() => setSearchOpen(true)}
          className="p-2.5 rounded-xl hover:bg-pink-50 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400 transition-colors"
          aria-label="Search"
          id="global-search-btn"
        >
          <Search size={18} />
        </button>

        {/* Streak Badge */}
        {profile && profile.streak > 0 && (
          <div className="hidden sm:flex items-center gap-1.5 bg-gradient-to-r from-orange-100 to-pink-100 dark:from-orange-900/20 dark:to-pink-900/20 rounded-2xl px-3 py-1.5">
            <span className="text-base">🔥</span>
            <span className="text-sm font-bold text-orange-500">{profile.streak}</span>
          </div>
        )}

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="p-2.5 rounded-xl hover:bg-pink-50 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400 transition-colors relative"
            aria-label="Notifications"
          >
            <Bell size={18} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-pink-400 rounded-full" />
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                className="absolute right-0 top-12 w-72 glass-card rounded-3xl shadow-2xl p-4 z-50"
                initial={{ opacity: 0, scale: 0.9, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: -10 }}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-800 dark:text-gray-100">Notifications</h3>
                  <button onClick={() => setNotifOpen(false)} className="p-1 hover:bg-pink-50 dark:hover:bg-white/10 rounded-lg">
                    <X size={14} className="text-gray-500" />
                  </button>
                </div>
                <div className="space-y-2">
                  <NotifItem icon="🎯" title="Study Reminder" message="Time for your Physics revision!" time="5m ago" />
                  <NotifItem icon="🏆" title="Achievement!" message="You earned 'First Week' badge." time="1h ago" />
                  <NotifItem icon="📅" title="Exam Alert" message="Math exam in 3 days. Start revising!" time="2h ago" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Avatar */}
        {profile && (
          <button onClick={() => navigate('/profile')}>
            <Avatar src={profile.photoURL} name={profile.displayName} size="sm" className="ring-2 ring-pink-200 dark:ring-pink-700 cursor-pointer hover:ring-pink-400 transition-all" />
          </button>
        )}
      </div>
    </header>
  );
};

const NotifItem: React.FC<{ icon: string; title: string; message: string; time: string }> = ({
  icon, title, message, time,
}) => (
  <div className="flex items-start gap-3 p-2.5 rounded-2xl hover:bg-pink-50/60 dark:hover:bg-white/5 transition-colors cursor-pointer">
    <div className="w-9 h-9 bg-gradient-to-br from-pink-100 to-lavender-100 dark:from-pink-900/30 dark:to-lavender-900/30 rounded-xl flex items-center justify-center text-base flex-shrink-0">
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <div className="text-sm font-semibold text-gray-700 dark:text-gray-200">{title}</div>
      <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{message}</div>
      <div className="text-xs text-pink-400 mt-0.5">{time}</div>
    </div>
  </div>
);

// Mobile Bottom Navigation
export const MobileBottomNav: React.FC = () => {
  const items = [
    { path: '/dashboard',  icon: '🏠', label: 'Home'  },
    { path: '/notes',      icon: '📝', label: 'Notes' },
    { path: '/chat',       icon: '🤖', label: 'AI'    },
    { path: '/focus',      icon: '⏱️', label: 'Focus' },
    { path: '/profile',    icon: '👤', label: 'Me'    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 md:hidden glass-card border-t border-pink-100/50 dark:border-white/5 rounded-none px-4 py-2">
      <div className="flex items-center justify-around">
        {items.map(({ path, icon, label }) => (
          <a key={path} href={path} className="flex flex-col items-center gap-0.5 p-2 rounded-xl hover:bg-pink-50 dark:hover:bg-white/10 transition-colors">
            <span className="text-xl">{icon}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">{label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
};
