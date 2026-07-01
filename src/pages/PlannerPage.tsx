import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  collection, query, where, getDocs, addDoc, updateDoc, deleteDoc,
  doc, serverTimestamp, orderBy,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/stores';
import { format, addDays, startOfWeek, endOfWeek } from 'date-fns';
import { Plus, Trash2, CheckCircle2, Circle, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, Select, TextArea } from '@/components/ui/Input';
import { PriorityBadge, Badge, EmptyState, Skeleton } from '@/components/ui';
import type { Task, Priority } from '@/types';
import { SUBJECT_LIST, SUBJECT_COLORS } from '@/types';
import toast from 'react-hot-toast';

const schema = z.object({
  title:       z.string().min(1, 'Title is required').max(200),
  description: z.string().optional(),
  subject:     z.string().optional(),
  dueDate:     z.string().min(1, 'Date is required'),
  dueTime:     z.string().optional(),
  priority:    z.enum(['low', 'medium', 'high', 'urgent']),
  tags:        z.string().optional(),
});
type FormData = z.infer<typeof schema>;

type ViewMode = 'daily' | 'weekly' | 'monthly';

export const PlannerPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [tasks, setTasks]     = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editTask, setEditTask]   = useState<Task | null>(null);
  const [viewMode, setViewMode]   = useState<ViewMode>('daily');
  const [currentDate, setCurrentDate] = useState(new Date());
  const uid = profile?.uid;

  const selectedDateStr = format(currentDate, 'yyyy-MM-dd');

  const loadTasks = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    try {
      let q;
      if (viewMode === 'daily') {
        q = query(collection(db, 'tasks'), where('userId', '==', uid), where('dueDate', '==', selectedDateStr), orderBy('priority', 'desc'));
      } else if (viewMode === 'weekly') {
        const start = format(startOfWeek(currentDate), 'yyyy-MM-dd');
        const end   = format(endOfWeek(currentDate), 'yyyy-MM-dd');
        q = query(collection(db, 'tasks'), where('userId', '==', uid), where('dueDate', '>=', start), where('dueDate', '<=', end), orderBy('dueDate'));
      } else {
        const start = format(new Date(currentDate.getFullYear(), currentDate.getMonth(), 1), 'yyyy-MM-dd');
        const end   = format(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0), 'yyyy-MM-dd');
        q = query(collection(db, 'tasks'), where('userId', '==', uid), where('dueDate', '>=', start), where('dueDate', '<=', end), orderBy('dueDate'));
      }
      const snap = await getDocs(q);
      setTasks(snap.docs.map(d => ({ id: d.id, ...d.data() } as Task)));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [uid, viewMode, selectedDateStr, currentDate]);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'medium', dueDate: selectedDateStr },
  });

  const openAdd = () => {
    setEditTask(null);
    reset({ priority: 'medium', dueDate: selectedDateStr });
    setModalOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditTask(task);
    reset({
      title:       task.title,
      description: task.description,
      subject:     task.subject,
      dueDate:     task.dueDate,
      dueTime:     task.dueTime,
      priority:    task.priority,
      tags:        task.tags?.join(', '),
    });
    setModalOpen(true);
  };

  const onSubmit = async (data: FormData) => {
    if (!uid) return;
    try {
      const payload = {
        userId:      uid,
        title:       data.title,
        description: data.description || '',
        subject:     data.subject || '',
        subjectColor: data.subject ? SUBJECT_COLORS[data.subject] || '#F48FB1' : '#F48FB1',
        dueDate:     data.dueDate,
        dueTime:     data.dueTime || '',
        priority:    data.priority as Priority,
        status:      'pending' as const,
        tags:        data.tags ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        updatedAt:   serverTimestamp(),
      };
      if (editTask) {
        await updateDoc(doc(db, 'tasks', editTask.id), payload);
        toast.success('Task updated!');
      } else {
        await addDoc(collection(db, 'tasks'), { ...payload, createdAt: serverTimestamp() });
        toast.success('Task added! ✅');
      }
      setModalOpen(false);
      loadTasks();
    } catch (err) { toast.error('Failed to save task'); }
  };

  const toggleComplete = async (task: Task) => {
    const next = task.status === 'completed' ? 'pending' : 'completed';
    await updateDoc(doc(db, 'tasks', task.id), {
      status: next,
      ...(next === 'completed' ? { completedAt: serverTimestamp() } : {}),
    });
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: next } : t));
  };

  const deleteTask = async (id: string) => {
    await deleteDoc(doc(db, 'tasks', id));
    setTasks(prev => prev.filter(t => t.id !== id));
    toast.success('Task deleted');
  };

  const navigate = (dir: 1 | -1) => {
    const offsets: Record<ViewMode, number> = { daily: 1, weekly: 7, monthly: 30 };
    setCurrentDate(prev => addDays(prev, dir * offsets[viewMode]));
  };

  const pendingCount   = tasks.filter(t => t.status === 'pending').length;
  const completedCount = tasks.filter(t => t.status === 'completed').length;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
        <div className="flex-1">
          <h1 className="font-display font-bold text-2xl text-gray-800 dark:text-gray-100">📅 Study Planner</h1>
          <p className="text-sm text-gray-500">{pendingCount} pending · {completedCount} completed</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View Mode */}
          <div className="flex bg-pink-50 dark:bg-white/10 rounded-2xl p-1 gap-1">
            {(['daily', 'weekly', 'monthly'] as ViewMode[]).map(m => (
              <button key={m} onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  viewMode === m ? 'bg-white dark:bg-white/20 text-pink-600 dark:text-pink-300 shadow-soft' : 'text-gray-500 hover:text-pink-500'
                }`}
              >
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
          <Button onClick={openAdd} icon={<Plus size={16} />} size="sm">Add Task</Button>
        </div>
      </motion.div>

      {/* Date Navigator */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-between mb-5 glass-card rounded-2xl p-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} icon={<ChevronLeft size={18} />} />
        <div className="text-center">
          <div className="font-display font-bold text-gray-800 dark:text-gray-100">
            {viewMode === 'daily' && format(currentDate, 'EEEE, MMMM d')}
            {viewMode === 'weekly' && `${format(startOfWeek(currentDate), 'MMM d')} – ${format(endOfWeek(currentDate), 'MMM d, yyyy')}`}
            {viewMode === 'monthly' && format(currentDate, 'MMMM yyyy')}
          </div>
          {format(currentDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd') && (
            <span className="text-xs text-pink-500 font-medium">Today</span>
          )}
        </div>
        <Button variant="ghost" size="icon" onClick={() => navigate(1)} icon={<ChevronRight size={18} />} />
      </motion.div>

      {/* Tasks */}
      {loading ? (
        <div className="space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-20 rounded-3xl" />)}</div>
      ) : tasks.length === 0 ? (
        <EmptyState icon={<Calendar size={32} className="text-pink-400" />} title="No tasks here"
          message={`No tasks for this ${viewMode} view. Add one to get started!`}
          action={<Button onClick={openAdd} icon={<Plus size={16} />}>Add First Task</Button>}
        />
      ) : (
        <AnimatePresence>
          <div className="space-y-3">
            {tasks.map((task, i) => (
              <motion.div key={task.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: i * 0.04 }}
                className={`glass-card rounded-3xl p-4 flex items-start gap-4 group hover:shadow-pink transition-all ${
                  task.status === 'completed' ? 'opacity-60' : ''
                }`}
              >
                {/* Checkbox */}
                <button onClick={() => toggleComplete(task)} className="mt-0.5 flex-shrink-0 transition-transform hover:scale-110">
                  {task.status === 'completed'
                    ? <CheckCircle2 size={22} className="text-pink-400 fill-pink-100 dark:fill-pink-900/30" />
                    : <Circle size={22} className="text-gray-300 dark:text-gray-600" />
                  }
                </button>

                {/* Content */}
                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openEdit(task)}>
                  <div className={`font-semibold text-gray-800 dark:text-gray-100 ${task.status === 'completed' ? 'line-through' : ''}`}>
                    {task.title}
                  </div>
                  {task.description && (
                    <div className="text-sm text-gray-400 truncate mt-0.5">{task.description}</div>
                  )}
                  <div className="flex items-center flex-wrap gap-2 mt-2">
                    {task.subject && (
                      <Badge color={task.subjectColor || '#F48FB1'} variant="soft">{task.subject}</Badge>
                    )}
                    <PriorityBadge priority={task.priority} />
                    {task.dueTime && (
                      <span className="text-xs text-gray-400">🕐 {task.dueTime}</span>
                    )}
                    {viewMode !== 'daily' && (
                      <span className="text-xs text-gray-400">📅 {task.dueDate}</span>
                    )}
                  </div>
                </div>

                {/* Delete */}
                <button
                  onClick={() => deleteTask(task.id)}
                  className="opacity-0 group-hover:opacity-100 p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-300 hover:text-red-400 transition-all"
                >
                  <Trash2 size={15} />
                </button>
              </motion.div>
            ))}
          </div>
        </AnimatePresence>
      )}

      {/* Add/Edit Task Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editTask ? 'Edit Task' : 'Add New Task'} size="md">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Task Title" placeholder="What do you need to do?" error={errors.title?.message} {...register('title')} />
          <TextArea label="Description (optional)" placeholder="Add more details..." rows={2} {...register('description')} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Subject" options={[{ value: '', label: 'No subject' }, ...SUBJECT_LIST.map(s => ({ value: s, label: s }))]} {...register('subject')} />
            <Select label="Priority" options={[{ value: 'low', label: '🟢 Low' }, { value: 'medium', label: '🟡 Medium' }, { value: 'high', label: '🟠 High' }, { value: 'urgent', label: '🔴 Urgent' }]} {...register('priority')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Due Date" type="date" error={errors.dueDate?.message} {...register('dueDate')} />
            <Input label="Time (optional)" type="time" {...register('dueTime')} />
          </div>
          <Input label="Tags (comma-separated)" placeholder="exam, revision, math" {...register('tags')} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" className="flex-1" loading={isSubmitting}>
              {editTask ? 'Update Task' : 'Add Task ✅'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
