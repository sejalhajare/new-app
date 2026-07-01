import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, CartesianGrid,
} from 'recharts';
import {
  BookOpen, Brain, Timer, Zap, Target, TrendingUp,
  CheckCircle2, Clock, Star, ChevronRight, Sparkles, Trophy,
} from 'lucide-react';
import {
  collection, query, where, getDocs, orderBy, limit, Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/stores';
import { StatCard, Skeleton, EmptyState } from '@/components/ui';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressBar, PriorityBadge } from '@/components/ui/index';
import { Badge } from '@/components/ui/index';
import { generateMotivationalQuote, generateStudyRecommendation } from '@/lib/gemini';
import {
  formatDate, getGreeting, formatDuration, getStreakEmoji, getLevelInfo,
} from '@/utils/helpers';
import type { Task, Exam, FocusSession } from '@/types';
import { format, subDays } from 'date-fns';

const WEEK_DAYS = Array.from({ length: 7 }, (_, i) => {
  const d = subDays(new Date(), 6 - i);
  return { date: format(d, 'yyyy-MM-dd'), label: format(d, 'EEE') };
});

export const DashboardPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [quote, setQuote]             = useState('');
  const [aiTip, setAiTip]             = useState('');
  const [tasks, setTasks]             = useState<Task[]>([]);
  const [exams, setExams]             = useState<Exam[]>([]);
  const [weekData, setWeekData]       = useState<{ label: string; minutes: number }[]>([]);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [loading, setLoading]         = useState(true);
  const [quoteLoading, setQuoteLoading] = useState(true);

  const uid = profile?.uid;

  const loadData = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    try {
      // Today's tasks
      const today = format(new Date(), 'yyyy-MM-dd');
      const tasksSnap = await getDocs(
        query(collection(db, 'tasks'), where('userId', '==', uid), where('dueDate', '==', today), limit(10))
      );
      setTasks(tasksSnap.docs.map(d => ({ id: d.id, ...d.data() } as Task)));

      // Upcoming exams
      const examsSnap = await getDocs(
        query(collection(db, 'exams'), where('userId', '==', uid), orderBy('date'), limit(3))
      );
      setExams(examsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Exam)));

      // Weekly study logs
      const logsSnap = await getDocs(
        query(collection(db, 'studyLogs'), where('userId', '==', uid),
          where('date', 'in', WEEK_DAYS.map(d => d.date)))
      );
      const logsMap: Record<string, number> = {};
      logsSnap.docs.forEach(d => {
        const data = d.data();
        logsMap[data.date] = (logsMap[data.date] || 0) + data.duration;
      });
      const week = WEEK_DAYS.map(d => ({ label: d.label, minutes: logsMap[d.date] || 0 }));
      setWeekData(week);
      setTotalMinutes(week.reduce((s, d) => s + d.minutes, 0));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [uid]);

  // Load AI content
  useEffect(() => {
    generateMotivationalQuote()
      .then(q => setQuote(q))
      .catch(() => setQuote('Every expert was once a beginner. Keep going! 🌟'))
      .finally(() => setQuoteLoading(false));

    if (profile?.subjects?.length) {
      generateStudyRecommendation(profile.subjects, `${totalMinutes} minutes studied today`)
        .then(tip => setAiTip(tip))
        .catch(() => setAiTip('Focus on your most challenging subject first — peak energy = peak performance!'));
    }
  }, [profile?.subjects]);

  useEffect(() => { loadData(); }, [loadData]);

  const levelInfo = profile ? getLevelInfo(profile.xp) : { level: 1, title: 'Beginner', progress: 0 };
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const todayHours = Math.floor(totalMinutes / 60);

  const containerVariants = {
    hidden: {},
    show:   { transition: { staggerChildren: 0.06 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show:   { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-6">

        {/* Hero greeting */}
        <motion.div variants={itemVariants} className="glass-card rounded-3xl p-6 md:p-8 bg-gradient-to-br from-pink-50/90 to-lavender-50/80 dark:from-pink-900/20 dark:to-lavender-900/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-pink-200/40 to-lavender-200/40 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2 pointer-events-none" />
          <div className="relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-pink-500 font-semibold text-sm mb-1">
                  {getGreeting()}, {profile?.displayName?.split(' ')[0] || 'Scholar'} {getStreakEmoji(profile?.streak || 0)}
                </p>
                <h1 className="font-display font-bold text-2xl md:text-3xl text-gray-800 dark:text-gray-100 mb-2">
                  Ready to level up today?
                </h1>
                {quoteLoading ? (
                  <Skeleton className="w-64 h-4" />
                ) : (
                  <p className="text-sm text-gray-600 dark:text-gray-300 italic max-w-lg">"{quote}"</p>
                )}
              </div>
              <div className="flex-shrink-0 text-right">
                <div className="text-4xl font-display font-black gradient-text">
                  {profile?.streak || 0}
                </div>
                <div className="text-xs text-gray-500 font-medium">day streak 🔥</div>
                <div className="mt-2 text-xs text-gray-400">Lv.{levelInfo.level} {levelInfo.title}</div>
                <ProgressBar value={levelInfo.progress} height="thin" className="w-28 mt-1 ml-auto" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* AI Recommendation */}
        {aiTip && (
          <motion.div variants={itemVariants} className="glass-card rounded-3xl p-5 border border-pink-200/30 dark:border-pink-700/20 bg-gradient-to-r from-pink-50/60 to-lavender-50/60 dark:from-pink-900/10 dark:to-lavender-900/10">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-pink-300 to-lavender-400 flex items-center justify-center flex-shrink-0 shadow-soft">
                <Sparkles size={18} className="text-white" />
              </div>
              <div>
                <p className="text-xs font-bold text-pink-500 mb-0.5 uppercase tracking-wide">AI Study Tip</p>
                <p className="text-sm text-gray-700 dark:text-gray-300">{aiTip}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Stats Row */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Today's Study" value={formatDuration(totalMinutes)} subtitle="keep going!" icon={<Clock size={20} />} color="#F48FB1" />
          <StatCard title="Tasks Done" value={`${completedTasks}/${tasks.length}`} subtitle="today" icon={<CheckCircle2 size={20} />} color="#CE93D8" />
          <StatCard title="XP Earned" value={`${profile?.xp || 0}`} subtitle={`Level ${levelInfo.level}`} icon={<Zap size={20} />} color="#FFCC80" />
          <StatCard title="Study Streak" value={`${profile?.streak || 0} days`} subtitle="don't break it!" icon={<Trophy size={20} />} color="#80DEEA" />
        </motion.div>

        {/* Main content grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Weekly Chart */}
          <motion.div variants={itemVariants} className="lg:col-span-2">
            <Card>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-display font-bold text-gray-800 dark:text-gray-100">Weekly Study Hours</h3>
                  <p className="text-sm text-gray-500">Total: {formatDuration(totalMinutes)} this week</p>
                </div>
                <Link to="/analytics">
                  <Button variant="ghost" size="sm" iconRight={<ChevronRight size={14} />}>View All</Button>
                </Link>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={weekData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="pinkGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#F48FB1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#F48FB1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(244,114,182,0.1)" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={v => `${Math.round(v/60)}h`} />
                  <Tooltip
                    contentStyle={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(244,114,182,0.2)', borderRadius: '12px' }}
                    formatter={(v: number) => [formatDuration(v), 'Study Time']}
                  />
                  <Area type="monotone" dataKey="minutes" stroke="#F48FB1" strokeWidth={2.5} fill="url(#pinkGrad)" dot={{ fill: '#F48FB1', strokeWidth: 2, r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>

          {/* Today's Tasks */}
          <motion.div variants={itemVariants}>
            <Card className="h-full">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-gray-800 dark:text-gray-100">Today's Tasks</h3>
                <Link to="/planner">
                  <Button variant="ghost" size="icon" icon={<ChevronRight size={16} />} />
                </Link>
              </div>
              {loading ? (
                <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 rounded-2xl" />)}</div>
              ) : tasks.length === 0 ? (
                <EmptyState icon="✅" title="All clear!" message="No tasks for today. Add some in the planner." />
              ) : (
                <div className="space-y-2.5">
                  {tasks.slice(0, 5).map(task => (
                    <div key={task.id} className="flex items-center gap-3 p-3 rounded-2xl bg-pink-50/50 dark:bg-white/5 hover:bg-pink-100/60 dark:hover:bg-white/10 transition-colors">
                      <input type="checkbox" defaultChecked={task.status === 'completed'} className="custom-checkbox" />
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium text-gray-700 dark:text-gray-200 truncate ${task.status === 'completed' ? 'line-through opacity-60' : ''}`}>
                          {task.title}
                        </div>
                        {task.subject && <div className="text-xs text-gray-400">{task.subject}</div>}
                      </div>
                      <PriorityBadge priority={task.priority} />
                    </div>
                  ))}
                  {tasks.length > 5 && (
                    <p className="text-xs text-center text-pink-400">+{tasks.length - 5} more tasks</p>
                  )}
                </div>
              )}
            </Card>
          </motion.div>
        </div>

        {/* Upcoming Exams & Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upcoming Exams */}
          <motion.div variants={itemVariants}>
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-gray-800 dark:text-gray-100">Upcoming Exams</h3>
                <Link to="/exams"><Button variant="ghost" size="icon" icon={<ChevronRight size={16} />} /></Link>
              </div>
              {loading ? (
                <div className="space-y-3">{[1,2].map(i => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
              ) : exams.length === 0 ? (
                <EmptyState icon="📅" title="No exams scheduled" message="Add your upcoming exams to stay prepared." />
              ) : (
                <div className="space-y-3">
                  {exams.map(exam => {
                    const daysLeft = Math.max(0, Math.ceil((new Date(exam.date).getTime() - Date.now()) / 86400000));
                    return (
                      <div key={exam.id} className="flex items-center gap-4 p-3.5 rounded-2xl bg-gradient-to-r from-pink-50/60 to-lavender-50/60 dark:from-pink-900/10 dark:to-lavender-900/10 border border-pink-100/50 dark:border-white/5">
                        <div className="text-center flex-shrink-0">
                          <div className="text-2xl font-display font-black text-pink-500">{daysLeft}</div>
                          <div className="text-xs text-gray-400">days left</div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm text-gray-800 dark:text-gray-100 truncate">{exam.title}</div>
                          <div className="text-xs text-gray-400">{exam.subject} • {formatDate(exam.date)}</div>
                          <ProgressBar value={exam.preparationPct} height="thin" className="mt-2" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </motion.div>

          {/* Quick Actions */}
          <motion.div variants={itemVariants}>
            <Card>
              <h3 className="font-display font-bold text-gray-800 dark:text-gray-100 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { to: '/notes',      emoji: '📝', label: 'New Note',        color: 'from-pink-100 to-pink-50' },
                  { to: '/chat',       emoji: '🤖', label: 'Ask AI Tutor',    color: 'from-lavender-100 to-lavender-50' },
                  { to: '/focus',      emoji: '⏱️', label: 'Start Focus',     color: 'from-green-100 to-green-50' },
                  { to: '/flashcards', emoji: '🃏', label: 'Study Flashcards', color: 'from-orange-100 to-orange-50' },
                  { to: '/quiz',       emoji: '🧠', label: 'Take a Quiz',     color: 'from-blue-100 to-blue-50' },
                  { to: '/revision',   emoji: '🔄', label: 'Quick Revision',  color: 'from-purple-100 to-purple-50' },
                ].map(({ to, emoji, label, color }) => (
                  <Link key={to} to={to}>
                    <motion.div
                      className={`bg-gradient-to-br ${color} dark:from-white/5 dark:to-white/5 rounded-2xl p-4 cursor-pointer hover:shadow-soft hover:-translate-y-0.5 transition-all duration-200 text-center`}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <div className="text-2xl mb-1">{emoji}</div>
                      <div className="text-xs font-semibold text-gray-600 dark:text-gray-300">{label}</div>
                    </motion.div>
                  </Link>
                ))}
              </div>
            </Card>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};
