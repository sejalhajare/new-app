import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, BookOpen, MessageSquare, Layers, Brain,
  Timer, Calendar, ClipboardList, BarChart3, BookMarked,
  Users, Zap, Settings, ChevronLeft, ChevronRight,
  GraduationCap, Trophy, LogOut, Sun, Moon,
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useAuthStore, useThemeStore } from '@/stores';
import { Avatar } from '@/components/ui';
import { cn } from '@/utils/helpers';
import { getLevelInfo } from '@/utils/helpers';

const navItems = [
  { path: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard',    color: '#F48FB1' },
  { path: '/planner',     icon: Calendar,        label: 'Study Planner', color: '#CE93D8' },
  { path: '/notes',       icon: BookOpen,        label: 'AI Notes',      color: '#80DEEA' },
  { path: '/chat',        icon: MessageSquare,   label: 'AI Chat Tutor', color: '#A5D6A7' },
  { path: '/flashcards',  icon: Layers,          label: 'Flashcards',    color: '#FFCC80' },
  { path: '/quiz',        icon: Brain,           label: 'Quiz System',   color: '#F48FB1' },
  { path: '/focus',       icon: Timer,           label: 'Focus Zone',    color: '#CE93D8' },
  { path: '/exams',       icon: GraduationCap,   label: 'Exam Tracker',  color: '#80DEEA' },
  { path: '/assignments', icon: ClipboardList,   label: 'Assignments',   color: '#FFAB91' },
  { path: '/attendance',  icon: Users,           label: 'Attendance',    color: '#A5D6A7' },
  { path: '/analytics',   icon: BarChart3,       label: 'Analytics',     color: '#90CAF9' },
  { path: '/revision',    icon: BookMarked,      label: 'AI Revision',   color: '#CE93D8' },
  { path: '/achievements',icon: Trophy,          label: 'Achievements',  color: '#FFCC80' },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle:  () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const { profile } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const levelInfo = profile ? getLevelInfo(profile.xp) : { level: 1, title: 'Beginner', progress: 0 };

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  return (
    <motion.aside
      className="glass-sidebar h-screen flex flex-col relative z-20 overflow-hidden"
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-pink-100/50 dark:border-white/5">
        <div className="w-10 h-10 flex-shrink-0 bg-gradient-to-br from-pink-300 to-lavender-400 rounded-2xl flex items-center justify-center shadow-pink">
          <span className="text-white text-lg">📚</span>
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="overflow-hidden"
            >
              <h1 className="font-display font-bold text-base gradient-text whitespace-nowrap">StudyFlow AI</h1>
              <p className="text-xs text-gray-400 whitespace-nowrap">Your Smart Study Buddy</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Toggle Button */}
      <button
        onClick={onToggle}
        className="absolute -right-3.5 top-16 w-7 h-7 bg-white dark:bg-gray-800 rounded-full border border-pink-200 dark:border-gray-700 flex items-center justify-center shadow-card hover:shadow-pink transition-all z-30"
        aria-label="Toggle Sidebar"
      >
        {collapsed ? <ChevronRight size={14} className="text-pink-400" /> : <ChevronLeft size={14} className="text-pink-400" />}
      </button>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5 scrollbar-none">
        {navItems.map(({ path, icon: Icon, label, color }) => (
          <NavLink key={path} to={path}>
            {({ isActive }) => (
              <motion.div
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-medium transition-all duration-150 cursor-pointer group',
                  isActive
                    ? 'bg-gradient-to-r from-pink-100 to-lavender-100 dark:from-pink-900/30 dark:to-lavender-900/30 text-pink-600 dark:text-pink-300 shadow-soft'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-pink-50/60 dark:hover:bg-white/10 hover:text-pink-500 dark:hover:text-pink-300'
                )}
                whileHover={{ x: 2 }}
              >
                <div
                  className={cn(
                    'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-all',
                    isActive ? 'shadow-soft' : ''
                  )}
                  style={{ background: isActive ? `${color}25` : 'transparent' }}
                >
                  <Icon size={17} style={{ color: isActive ? color : undefined }} />
                </div>
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="whitespace-nowrap"
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Section */}
      <div className="px-2 py-3 border-t border-pink-100/50 dark:border-white/5 space-y-1">
        {/* XP Bar */}
        <AnimatePresence>
          {!collapsed && profile && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-2 pb-2"
            >
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Lv.{levelInfo.level} {levelInfo.title}</span>
                <span className="text-pink-400">{profile.xp} XP</span>
              </div>
              <div className="h-1.5 bg-pink-100 dark:bg-pink-900/20 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-pink-400 to-lavender-400 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${levelInfo.progress}%` }}
                  transition={{ duration: 1, delay: 0.5 }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Theme Toggle */}
        <button onClick={toggleTheme} className="nav-item w-full">
          {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          <AnimatePresence>
            {!collapsed && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        {/* Settings */}
        <NavLink to="/profile">
          {({ isActive }) => (
            <div className={cn('nav-item', isActive && 'active')}>
              <Settings size={17} />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    Profile & Settings
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          )}
        </NavLink>

        {/* User Profile */}
        {profile && (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-pink-50/60 dark:hover:bg-white/10 cursor-pointer group"
            onClick={handleLogout}
          >
            <Avatar src={profile.photoURL} name={profile.displayName} size="sm" className="flex-shrink-0" />
            <AnimatePresence>
              {!collapsed && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 overflow-hidden">
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-200 truncate">{profile.displayName}</div>
                  <div className="text-xs text-gray-400 truncate flex items-center gap-1">
                    <LogOut size={10} className="text-pink-400 group-hover:text-red-400 transition-colors" />
                    Sign out
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.aside>
  );
};
