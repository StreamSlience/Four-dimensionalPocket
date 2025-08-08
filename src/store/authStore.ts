import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { loginUser, registerUser } from '../api/users';

export interface User {
  id: number;
  username: string;
  role: 'admin' | 'user';
  email?: string;
  phone?: string;
  lastLoginAt?: Date;
  createdAt: Date;
  status: 'active' | 'disabled';
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
}



export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      login: async (username: string, password: string) => {
        try {
          const response = await loginUser({ username, password });
          
          set({
            user: response.user,
            token: response.token,
            isAuthenticated: true
          });
          
          return true;
        } catch (error) {
          console.error('Login error:', error);
          return false;
        }
      },

      register: async (username: string, password: string) => {
        try {
          await registerUser({ username, password });
          return true;
        } catch (error) {
          console.error('Register error:', error);
          return false;
        }
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false
        });
      },

      updateUser: (userData: Partial<User>) => {
        const { user } = get();
        if (user) {
          set({
            user: { ...user, ...userData }
          });
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
);