import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? '';
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';

/** Флаг: переменные окружения не заполнены. */
const configMissing = !SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY;

if (configMissing) {
  console.warn(
    'Supabase: VITE_SUPABASE_URL и VITE_SUPABASE_PUBLISHABLE_KEY не заданы. ' +
    'Скопируйте .env.example в .env.local и укажите значения вашего проекта.'
  );
}

/**
 * Клиент-заглушка, который выбрасывает ошибки при любом вызове.
 * Применяется, когда Supabase не сконфигурирован, чтобы приложение
 * не падало при старте, а явные ошибки возникали только при попытке
 * использовать БД / Auth.
 */
function createFallbackClient() {
  const msg = (action) =>
    `Supabase не подключён: ${action}. Проверьте .env.local — переменные VITE_SUPABASE_URL и VITE_SUPABASE_PUBLISHABLE_KEY должны быть заданы.`;

  const fallback = {
    auth: {
      getSession: () => Promise.resolve({ data: { session: null }, error: new Error(msg('getSession')) }),
      signUp: () => Promise.reject(new Error(msg('signUp'))),
      signInWithPassword: () => Promise.reject(new Error(msg('signInWithPassword'))),
      signOut: () => Promise.reject(new Error(msg('signOut'))),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      getUser: () => Promise.reject(new Error(msg('getUser'))),
    },
    from: () => ({
      select: () => Promise.reject(new Error(msg('select'))),
      insert: () => Promise.reject(new Error(msg('insert'))),
      update: () => Promise.reject(new Error(msg('update'))),
      delete: () => Promise.reject(new Error(msg('delete'))),
    }),
  };

  return fallback;
}

export const supabase = configMissing
  ? createFallbackClient()
  : createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
