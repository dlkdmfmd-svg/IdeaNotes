import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from './lib/supabase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Асинхронное восстановление сессии при загрузке страницы
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const u = session.user;
        setCurrentUser({
          user: u,
          email: (u.email ?? '').trim().toLowerCase(),
        });
      }
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, []);

  /**
   * Регистрация нового пользователя через Supabase Auth.
   * После успешной регистрации вызывает seed_user_data() для создания демо-данных.
   * @param {string} email
   * @param {string} password
   * @returns {{ ok: boolean; error?: string }}
   */
  const register = useCallback(async (email, password) => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (trimmedPassword.length < 6) {
      return { ok: false, error: 'Пароль должен быть не менее 6 символов' };
    }

    const { data, error: authError } = await supabase.auth.signUp({
      email: trimmedEmail,
      password: trimmedPassword,
    });

    if (authError) {
      return { ok: false, error: authError.message };
    }

    // Если пользователь создан — вызываем функцию базы данных для демо-данных
    if (data?.user) {
      // seed_user_data работает через RPC, требует аутентификации
      // После signUp сессия уже установлена Supabase SDK
      const { error: seedError } = await supabase.rpc('seed_user_data');
      if (seedError) {
        console.error('Ошибка создания демо-данных:', seedError);
        // Не блокируем регистрацию — демо можно создать позже
      }

      const user = data.user;
      setCurrentUser({
        user,
        email: (user.email ?? trimmedEmail).trim().toLowerCase(),
      });
    }

    return { ok: true };
  }, []);

  /**
   * Вход зарегистрированного пользователя через Supabase Auth.
   * @param {string} email
   * @param {string} password
   * @returns {{ ok: boolean; error?: string }}
   */
  const login = useCallback(async (email, password) => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password: trimmedPassword,
    });

    if (authError) {
      return { ok: false, error: authError.message };
    }

    if (data?.session?.user) {
      const u = data.session.user;
      setCurrentUser({
        user: u,
        email: (u.email ?? trimmedEmail).trim().toLowerCase(),
      });
    }

    return { ok: true };
  }, []);

  /**
   * Выход из аккаунта.
   */
  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setError(null);
  }, []);

  /**
   * Слушает изменения сессии (вход, выход, обновление токена).
   * Не выполняет асинхронные запросы к БД — только обновляет состояние.
   */
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const u = session.user;
        setCurrentUser({
          user: u,
          email: (u.email ?? '').trim().toLowerCase(),
        });
      } else {
        setCurrentUser(null);
      }
      setError(null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, loading, error, register, login, logout, setError }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Хук для миграции данных.
 * Больше не нужен — данные не мигрируются из localStorage.
 * Демо-данные создаются через seed_user_data() в базе данных.
 * Сохранён для совместимости с App.jsx — всегда возвращает migrationReady: true.
 * @returns {{ migrationReady: boolean, isMigrating: boolean, migrationError: null }}
 */
export function useMigration() {
  return { migrationReady: true, isMigrating: false, migrationError: null };
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth должен использоваться внутри AuthProvider');
  }
  return ctx;
}
