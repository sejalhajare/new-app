import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, differenceInDays, parseISO } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string, fmt = 'MMM d, yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, fmt);
}

export function formatRelative(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
}

export function daysUntil(dateStr: string): number {
  return differenceInDays(parseISO(dateStr), new Date());
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Good night';
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function calculateAttendancePct(attended: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((attended / total) * 100);
}

export function classesNeeded(attended: number, total: number, required: number): number {
  // How many classes to attend to reach required%
  const target = required / 100;
  const needed = Math.ceil((target * total - attended) / (1 - target));
  return Math.max(0, needed);
}

export function getLevelInfo(xp: number): { level: number; title: string; nextXP: number; progress: number } {
  const levels = [
    { title: 'Beginner', xp: 0 },
    { title: 'Explorer', xp: 100 },
    { title: 'Learner', xp: 300 },
    { title: 'Scholar', xp: 600 },
    { title: 'Thinker', xp: 1000 },
    { title: 'Academic', xp: 1500 },
    { title: 'Expert', xp: 2200 },
    { title: 'Master', xp: 3000 },
    { title: 'Genius', xp: 4200 },
    { title: 'Legend', xp: 6000 },
  ];
  let level = 1;
  for (let i = levels.length - 1; i >= 0; i--) {
    if (xp >= levels[i].xp) { level = i + 1; break; }
  }
  const current = levels[level - 1];
  const next    = levels[level] || { xp: current.xp + 2000, title: 'Legend' };
  const progress = Math.round(((xp - current.xp) / (next.xp - current.xp)) * 100);
  return { level, title: current.title, nextXP: next.xp, progress: Math.min(100, progress) };
}

export function getProductivityScore(
  studyMinutes: number,
  tasksCompleted: number,
  focusSessions: number
): number {
  const studyScore  = Math.min(40, (studyMinutes / 240) * 40);
  const taskScore   = Math.min(30, tasksCompleted * 10);
  const focusScore  = Math.min(30, focusSessions * 10);
  return Math.round(studyScore + taskScore + focusScore);
}

export function truncate(text: string, length = 100): string {
  return text.length > length ? text.slice(0, length) + '...' : text;
}

export function randomColor(): string {
  const colors = ['#F48FB1', '#CE93D8', '#80DEEA', '#A5D6A7', '#FFCC80', '#FFAB91', '#80CBC4', '#B39DDB', '#90CAF9'];
  return colors[Math.floor(Math.random() * colors.length)];
}

export function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}

export function wordCount(html: string): number {
  return stripHtml(html).split(/\s+/).filter(Boolean).length;
}

export function getPriorityColor(priority: string): string {
  const map: Record<string, string> = {
    low:    '#A5D6A7',
    medium: '#FFCC80',
    high:   '#F48FB1',
    urgent: '#f87171',
  };
  return map[priority] || '#E0E0E0';
}

export function getStreakEmoji(streak: number): string {
  if (streak >= 30) return '🔥🔥🔥';
  if (streak >= 14) return '🔥🔥';
  if (streak >= 7)  return '🔥';
  if (streak >= 3)  return '⚡';
  return '✨';
}

// Spaced Repetition (SM-2 algorithm)
export function calculateNextReview(
  difficulty: 0 | 1 | 2 | 3 | 4,
  repetitions: number,
  interval: number,
  easeFactor: number
): { interval: number; repetitions: number; easeFactor: number; nextReview: Date } {
  const q = difficulty; // 0=hard, 1=fail, 2=hard, 3=ok, 4=easy
  let newInterval = interval;
  let newReps     = repetitions;
  let newEF       = easeFactor;

  if (q >= 3) {
    if (newReps === 0)      newInterval = 1;
    else if (newReps === 1) newInterval = 6;
    else                    newInterval = Math.round(interval * newEF);
    newReps += 1;
  } else {
    newReps     = 0;
    newInterval = 1;
  }

  newEF = Math.max(1.3, newEF + 0.1 - (4 - q) * (0.08 + (4 - q) * 0.02));

  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + newInterval);

  return { interval: newInterval, repetitions: newReps, easeFactor: newEF, nextReview };
}
