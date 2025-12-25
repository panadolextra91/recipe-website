import { create } from 'zustand';
import { User } from '@/types';

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
  isAuthenticated: () => boolean;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('auth-user') || 'null') : null,
  token: typeof window !== 'undefined' ? localStorage.getItem('auth-token') : null,
  setAuth: (user, token) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth-user', JSON.stringify(user));
      localStorage.setItem('auth-token', token);
    }
    set({ user, token });
  },
  clearAuth: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth-user');
      localStorage.removeItem('auth-token');
    }
    set({ user: null, token: null });
  },
  isAuthenticated: () => !!get().user && !!get().token,
  isAdmin: () => get().user?.role === 'ADMIN',
}));

