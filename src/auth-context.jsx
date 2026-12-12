import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from './lib/supabase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
    if (!data?.session) return { ok: false, error: 'Подтвердите email и войдите в аккаунт.' };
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

    if (!data?.session) return { ok: false, error: 'Не удалось открыть сессию.' };
    return { ok: true };
  }, []);

  /**
   * Выход из аккаунта.
   */
  const logout = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  useEffect(() => {
    let active = true;
    let received = false;
    function apply(session) {
      if (!active) return;
      const user = session?.user;
      setCurrentUser(user ? { user, email: (user.email ?? '').trim().toLowerCase() } : null);
      setError(null);
      setLoading(false);
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      received = true;
      apply(session);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (!received) apply(data?.session);
    }).catch(() => { if (!received) apply(null); });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, loading, error, register, login, logout, setError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth должен использоваться внутри AuthProvider');
  }
  return ctx;
}
