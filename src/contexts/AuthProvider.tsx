import { useState, useEffect, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { AuthContext, type AuthContextType } from './AuthContext';
import type { User, Session } from '@supabase/supabase-js';
import type { DbProfile } from '@/types/db';

// Провайдер - оборачивает все приложение
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null); // Состояние -  пользователь
  const [session, setSession] = useState<Session | null>(null); // Состояние - сессия
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState(true); // Состояние загрузка(true - пока проверяем сессию при старте)

  const loadProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Ошибка загзузки профиля:', error.message);
      return;
    }
    setProfile(data as DbProfile | null);
  };

  const refreshProfile = async () => {
    if (user) {
      await loadProfile(user.id);
    }
  };

  // useEffect - при монтировании проверка сессии + подписка на изменения
  useEffect(() => {
    // Получаем текущию сессию если есть
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        setSession(session); // сохраняем сессию
        setUser(session?.user ?? null); // сохраняем пользователя или (null)

        if (session?.user) {
          void loadProfile(session.user.id);
        } else {
          setProfile(null);
        }
        setLoading(false); // загрузка завершина
      })
      .catch(() => setLoading(false));

    // Подписка на изменения auth(вход/выход/обновление токена)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session); // обновление сессии
      setUser(session?.user ?? null); // обновление пользователя

      if (session?.user) {
        void loadProfile(session.user.id);
      } else {
        setProfile(null);
      }
    });
    return () => subscription.unsubscribe(); // отписка при размонтировании
  }, []);

  // функция регистрации
  const signUp = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
      },
    }); // запрос в supabase

    if (error) return { error: error.message };
    return { error: null, needsConfirmation: !data.session }; // возврат монтировании или null
  };

  // функция входа
  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  };

  // функция выхода
  const signOut = async () => {
    await supabase.auth.signOut(); // разлогирование
    // состояние user / session обновится автоматом через onAuthStateChange
  };

  // значение контекста
  const value: AuthContextType = {
    user,
    session,
    profile,
    loading,
    refreshProfile,
    signUp,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
