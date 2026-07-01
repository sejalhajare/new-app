import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile } from '@/types';
import { User } from 'firebase/auth';

interface AuthState {
  user:        User | null;
  profile:     UserProfile | null;
  loading:     boolean;
  initialized: boolean;
  setUser:     (user: User | null) => void;
  setProfile:  (profile: UserProfile | null) => void;
  setLoading:  (loading: boolean) => void;
  setInitialized: (val: boolean) => void;
  logout:      () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  user:        null,
  profile:     null,
  loading:     true,
  initialized: false,
  setUser:     (user)    => set({ user }),
  setProfile:  (profile) => set({ profile }),
  setLoading:  (loading) => set({ loading }),
  setInitialized: (val)  => set({ initialized: val }),
  logout: () => set({ user: null, profile: null }),
}));

interface ThemeState {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      toggleTheme: () => {
        const next = get().theme === 'light' ? 'dark' : 'light';
        set({ theme: next });
        document.documentElement.classList.toggle('dark', next === 'dark');
      },
      setTheme: (theme) => {
        set({ theme });
        document.documentElement.classList.toggle('dark', theme === 'dark');
      },
    }),
    { name: 'studyflow-theme' }
  )
);

interface UIState {
  sidebarOpen:     boolean;
  activeModal:     string | null;
  searchOpen:      boolean;
  setSidebarOpen:  (v: boolean) => void;
  toggleSidebar:   () => void;
  openModal:       (id: string) => void;
  closeModal:      () => void;
  setSearchOpen:   (v: boolean) => void;
}

export const useUIStore = create<UIState>()((set, get) => ({
  sidebarOpen:    true,
  activeModal:    null,
  searchOpen:     false,
  setSidebarOpen: (v)  => set({ sidebarOpen: v }),
  toggleSidebar:  ()   => set({ sidebarOpen: !get().sidebarOpen }),
  openModal:      (id) => set({ activeModal: id }),
  closeModal:     ()   => set({ activeModal: null }),
  setSearchOpen:  (v)  => set({ searchOpen: v }),
}));
