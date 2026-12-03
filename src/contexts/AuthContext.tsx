import { createContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { DbProfile } from '@/types/db';

export interface AuthContextType {
  user: User | null; // Текущий пользователь
  session: Session | null; // Текущая сессия (JWT)
  profile: DbProfile | null;
  loading: boolean; // Идет ли загрузка
  refreshProfile: () => Promise<void>;
  signUp: (
    email: string,
    password: string
  ) => Promise<{ error: string | null; needsConfirmation?: boolean }>; // Регистрация
  signIn: (email: string, password: string) => Promise<{ error: string | null }>; // Вход
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined); // Создаем контекст
