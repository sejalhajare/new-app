import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar, MobileBottomNav } from './Navbar';

const pageTitles: Record<string, string> = {
  '/dashboard':   '',
  '/planner':     'Study Planner',
  '/notes':       'AI Notes',
  '/chat':        'AI Chat Tutor',
  '/flashcards':  'Smart Flashcards',
  '/quiz':        'Quiz System',
  '/focus':       'Focus Zone',
  '/exams':       'Exam Tracker',
  '/assignments': 'Assignments',
  '/attendance':  'Attendance Tracker',
  '/analytics':   'Progress Analytics',
  '/revision':    'AI Revision Mode',
  '/achievements':'Achievements & XP',
  '/profile':     'Profile & Settings',
};

export const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const location = useLocation();
  const title = pageTitles[location.pathname] ?? '';

  return (
    <div className="flex h-screen overflow-hidden gradient-bg">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex flex-shrink-0">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative w-[260px] h-full">
            <Sidebar collapsed={false} onToggle={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar
          onMenuClick={() => setMobileSidebarOpen(true)}
          title={title}
        />
        <main className="flex-1 overflow-y-auto pb-20 md:pb-6">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="h-full"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
};
