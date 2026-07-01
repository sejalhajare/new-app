// ===== User & Auth =====
export interface UserProfile {
  uid:           string;
  email:         string;
  displayName:   string;
  photoURL?:     string;
  bio?:          string;
  college?:      string;
  degree?:       string;
  year?:         number;
  subjects:      string[];
  createdAt:     Date;
  updatedAt:     Date;
  xp:            number;
  level:         number;
  streak:        number;
  lastStudyDate?: string;
  theme:         'light' | 'dark' | 'auto';
  notifications: boolean;
}

// ===== Tasks / Planner =====
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export interface Task {
  id:          string;
  userId:      string;
  title:       string;
  description?: string;
  subject?:    string;
  subjectColor?: string;
  dueDate:     string; // ISO date string
  dueTime?:    string;
  priority:    Priority;
  status:      TaskStatus;
  recurring?:  'daily' | 'weekly' | 'monthly' | null;
  tags:        string[];
  createdAt:   Date;
  completedAt?: Date;
}

// ===== Notes =====
export interface Note {
  id:          string;
  userId:      string;
  title:       string;
  content:     string; // HTML from TipTap
  subject?:    string;
  folderId?:   string;
  tags:        string[];
  isFavorite:  boolean;
  attachments: Attachment[];
  createdAt:   Date;
  updatedAt:   Date;
  wordCount:   number;
}

export interface NoteFolder {
  id:       string;
  userId:   string;
  name:     string;
  color:    string;
  icon?:    string;
  noteCount: number;
}

export interface Attachment {
  id:    string;
  name:  string;
  url:   string;
  type:  string;
  size:  number;
}

// ===== Flashcards =====
export interface FlashcardDeck {
  id:          string;
  userId:      string;
  title:       string;
  subject?:    string;
  color:       string;
  cardCount:   number;
  createdAt:   Date;
  updatedAt:   Date;
  lastReviewed?: Date;
}

export interface Flashcard {
  id:            string;
  deckId:        string;
  userId:        string;
  front:         string;
  back:          string;
  imageUrl?:     string;
  difficulty:    0 | 1 | 2 | 3 | 4; // 0=new, 1=hard, 2=medium, 3=easy, 4=mastered
  nextReview:    Date;
  interval:      number; // days
  repetitions:   number;
  easeFactor:    number;
}

// ===== Quizzes =====
export interface QuizQuestion {
  id:          string;
  question:    string;
  options:     string[];
  correct:     number;
  explanation: string;
  subject?:    string;
  difficulty:  'easy' | 'medium' | 'hard';
}

export interface Quiz {
  id:          string;
  userId:      string;
  title:       string;
  subject?:    string;
  questions:   QuizQuestion[];
  timeLimit?:  number; // seconds
  createdAt:   Date;
}

export interface QuizAttempt {
  id:          string;
  userId:      string;
  quizId:      string;
  quizTitle:   string;
  subject?:    string;
  score:       number;
  total:       number;
  percentage:  number;
  timeTaken:   number;
  answers:     number[];
  completedAt: Date;
}

// ===== Focus Sessions =====
export interface FocusSession {
  id:          string;
  userId:      string;
  type:        'pomodoro' | 'deep_focus' | 'custom';
  duration:    number; // minutes
  subject?:    string;
  completed:   boolean;
  startedAt:   Date;
  endedAt?:    Date;
}

// ===== Exams =====
export interface Exam {
  id:          string;
  userId:      string;
  title:       string;
  subject:     string;
  date:        string;
  time?:       string;
  location?:   string;
  topics:      string[];
  preparationPct: number;
  syllabusItems: { topic: string; completed: boolean }[];
  createdAt:   Date;
}

// ===== Assignments =====
export interface Assignment {
  id:          string;
  userId:      string;
  title:       string;
  subject:     string;
  description?: string;
  dueDate:     string;
  priority:    Priority;
  status:      TaskStatus;
  progress:    number; // 0-100
  attachments: Attachment[];
  createdAt:   Date;
}

// ===== Attendance =====
export interface AttendanceSubject {
  id:            string;
  userId:        string;
  name:          string;
  color:         string;
  totalClasses:  number;
  attendedClasses: number;
  requiredPct:   number; // minimum attendance %
}

export interface AttendanceRecord {
  id:        string;
  userId:    string;
  subjectId: string;
  date:      string;
  status:    'present' | 'absent' | 'late';
}

// ===== Analytics =====
export interface StudyLog {
  id:        string;
  userId:    string;
  date:      string; // YYYY-MM-DD
  duration:  number; // minutes
  subject?:  string;
  type:      'study' | 'quiz' | 'flashcard' | 'focus';
}

export interface DailyStreak {
  userId:      string;
  streak:      number;
  longestStreak: number;
  lastStudyDate: string;
  studyDates:  string[];
}

// ===== Chat =====
export interface ChatMessage {
  id:        string;
  role:      'user' | 'assistant';
  content:   string;
  timestamp: Date;
  isLoading?: boolean;
}

export interface Conversation {
  id:        string;
  userId:    string;
  title:     string;
  messages:  ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

// ===== Gamification =====
export interface Achievement {
  id:          string;
  title:       string;
  description: string;
  icon:        string;
  xpReward:    number;
  condition:   string;
  unlockedAt?: Date;
}

export interface DailyChallenge {
  id:          string;
  title:       string;
  description: string;
  xpReward:    number;
  type:        'study' | 'quiz' | 'focus' | 'notes' | 'streak';
  target:      number;
  progress:    number;
  completed:   boolean;
  date:        string;
}

// ===== Notifications =====
export interface AppNotification {
  id:        string;
  userId:    string;
  title:     string;
  message:   string;
  type:      'reminder' | 'achievement' | 'ai' | 'system';
  read:      boolean;
  createdAt: Date;
  link?:     string;
}

// ===== Subject Colors =====
export const SUBJECT_COLORS: Record<string, string> = {
  Mathematics:  '#F48FB1',
  Physics:      '#CE93D8',
  Chemistry:    '#80DEEA',
  Biology:      '#A5D6A7',
  English:      '#FFCC80',
  History:      '#FFAB91',
  Geography:    '#80CBC4',
  Economics:    '#B39DDB',
  'Computer Science': '#90CAF9',
  Psychology:   '#F8BBD0',
  Other:        '#E0E0E0',
};

export const SUBJECT_LIST = Object.keys(SUBJECT_COLORS);
