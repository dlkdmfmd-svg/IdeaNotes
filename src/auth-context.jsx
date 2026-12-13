import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from './lib/supabase.js';

const AuthContext = createContext(null);

const SUPABASE_REDIRECT_URL = import.meta.env.VITE_SUPABASE_AUTH_REDIRECT_URI ||
  `${window.location.origin}${import.meta.env.BASE_URL}`;

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recoverySession, setRecoverySession] = useState(null);
  const [showResetSuccess, setShowResetSuccess] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [requestAgain,setRequestAgain] = useState(false);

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
      return { ok: false, error: 'Не удалось создать аккаунт. Попробуйте ещё раз.' };
    }

    // Если пользователь создан — вызываем функцию базы данных для демо-данных
    if (!data?.session) return { ok: false, error: 'Подтвердите email и войдите в аккаунт.' };
    return { ok: true };
  }, []);

  /**
   * Вход зарегистрированного пользователя через Supabase Auth.
   */
  const login = useCallback(async (email, password) => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password: trimmedPassword,
    });

    if (authError) {
      return { ok: false, error: 'Не удалось войти. Проверьте email и пароль.' };
    }

    if (!data?.session) return { ok: false, error: 'Не удалось открыть сессию.' };

    // Сбросить сообщение об успешной смене пароля после входа
    setShowResetSuccess(false);

    return { ok: true };
  }, []);

  /**
   * Выход из аккаунта.
   */
  const logout = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  /**
   * Запрос ссылки на восстановление пароля по email.
   * Одинаковое нейтральное сообщение независимо от существования аккаунта.
   */
  const resetPassword = useCallback(async (email) => {
    const trimmedEmail = email.trim().toLowerCase();

    const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
      redirectTo: SUPABASE_REDIRECT_URL,
    });

    // Supabase не различает существующий и несуществующий email —
    // возвращает успех в обоих случаях. Если же произошла техническая ошибка,
    // передаём её наверх с нейтральным текстом.
    if (error) {
      return { ok: false, error: 'Не удалось отправить письмо. Попробуйте ещё раз.' };
    }

    return { ok: true };
  }, []);

  /**
   * Обновление пароля пользователя (вызывается после клика по ссылке из письма).
   */
  const updateUserPassword = useCallback(async (newPassword) => {
    const trimmedPassword = newPassword.trim();

    if (trimmedPassword.length < 6) {
      return { ok: false, error: 'Пароль должен содержать минимум 6 символов' };
    }

    const { error } = await supabase.auth.updateUser({
      password: trimmedPassword,
    });

    if (error) {
      const isTokenError =
        error.message?.includes('expired') ||
        error.message?.includes('invalid') ||
        error.message?.includes('Invalid');

      if (isTokenError) {
        return { ok: false, error: 'Ссылка для восстановления пароля недействительна или истекла. Запросите новую ссылку.' };
      }

      return { ok: false, error: 'Не удалось изменить пароль. Попробуйте ещё раз.' };
    }

    return { ok: true };
  }, []);

  const finishRecovery = useCallback(async (retry=false) => {
    await logout();
    setRecoverySession(null);
    setCurrentUser(null);
    setRequestAgain(retry);
    setShowResetSuccess(!retry);
  }, [logout]);

  /**
   * Сброс сообщения об успешной смене пароля.
   */
  const dismissResetSuccess = useCallback(() => {
    setShowResetSuccess(false);
  }, []);

  /**
   * Сброс сообщения об ошибке авторизации.
   */
  const dismissAuthMessage = useCallback(() => {
    setAuthMessage('');
  }, []);

  useEffect(() => {
    let active = true;

    function apply(session) {
      if (!active) return;
      const user = session?.user;
      setCurrentUser(user ? { user, email: (user.email ?? '').trim().toLowerCase() } : null);
      setError(null);
      setLoading(false);
    }

    const parts = [window.location.search, window.location.hash.slice(1)];
    if (parts.some(p => new URLSearchParams(p).has('error_code') || new URLSearchParams(p).has('error'))) {
      setAuthMessage('Ссылка недействительна или истекла. Запросите новую.');
      window.history.replaceState(null, '', window.location.pathname);
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      apply(session);
      if (event === 'PASSWORD_RECOVERY') {
        const user = session?.user;
        if (user) {
          setRecoverySession({ user, email: (user.email ?? '').trim().toLowerCase() });
        }
      }

      if (event === 'SIGNED_OUT' || event === 'SIGNED_IN') {
        setRecoverySession(prev => prev && prev.user.id === session?.user?.id ? prev : null);
        setAuthMessage('');
        setRequestAgain(false);
        setShowResetSuccess(false);
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;

      // Обработка ошибки при первоначальной загрузке (просроченная/недействительная ссылка)
      if (error) {
        setAuthMessage('Не удалось подтвердить ссылку. Запросите новую ссылку для восстановления пароля.');
      }

      apply(data?.session);
    }).catch(() => {
      if (active) apply(null);
    });

    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  return (
    <AuthContext.Provider value={{
      currentUser,
      loading,
      error,
      register,
      login,
      logout,
      resetPassword,
      updateUserPassword,
      setError,
      recoverySession,
      finishRecovery, requestAgain, setRequestAgain,
      showResetSuccess,
      dismissResetSuccess,
      authMessage,
      dismissAuthMessage,
    }}>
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
