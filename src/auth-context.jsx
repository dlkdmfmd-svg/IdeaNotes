import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  AUTH_STORAGE_KEY,
  USERS_STORAGE_KEY,
  isMigrated,
  setMigrated,
  isDemoProcessed,
  setDemoProcessed,
  readIdeasFor,
  writeIdeasFor,
  readCategoriesFor,
  writeCategoriesFor,
  createGlobalDemoIdeas,
} from './storage.js';
import { DEFAULT_CATEGORIES } from './data/defaultCategories.js';

const AuthContext = createContext(null);

/**
 * Читает текущую сессию из localStorage.
 * @returns {{ email: string } | null}
 */
function loadSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.email === 'string') {
      return { email: parsed.email };
    }
  } catch {
    // игнорируем
  }
  return null;
}

/**
 * Сохраняет сессию.
 * @param {{ email: string }} user
 */
function saveSession(user) {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // игнорируем
  }
}

/**
 * Удаляет сессию.
 */
function clearSession() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // игнорируем
  }
}

/**
 * Читает список пользователей.
 * @returns {{ email: string; password: string }[]}
 */
function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // игнорируем
  }
  return [];
}

/**
 * Сохраняет список пользователей.
 * @param {{ email: string; password: string }[]} users
 */
function writeUsers(users) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    return true;
  } catch {
    return false;
  }
}

/**
 * Добавляет 4 демо-идеи в каталог нового пользователя.
 * Вызывается один раз при регистрации.
 * @param {string} email
 */
function addDemoIdeasToUser(email) {
  const demoIdeas = createGlobalDemoIdeas();
  if (!Array.isArray(demoIdeas)) return;

  const now = new Date().toISOString();
  const withOwner = demoIdeas.map((demo) => ({
    ...demo,
    id: crypto.randomUUID(),
    ownerId: email,
    createdAt: now,
    updatedAt: now,
  }));

  writeIdeasFor(email, withOwner);
}

/**
 * Добавляет недостающие стандартные категории в каталог пользователя.
 * Безопасное объединение: переименованные и пользовательские категории сохраняются.
 * Возвращает true, если были добавлены новые категории.
 * @param {string} email
 * @returns {boolean}
 */
export function ensureDefaultCategories(email) {
  const MAX = 11;
  const existingCats = readCategoriesFor(email);
  if (!Array.isArray(existingCats)) {
    // Категории ещё не инициализированы — записываем все стандартные
    writeCategoriesFor(email, DEFAULT_CATEGORIES);
    return true;
  }

  // Собираем ID существующих стандартных категорий
  const standardIds = new Set(DEFAULT_CATEGORIES.map((c) => c.id));
  const existingStandardIds = new Set(
    existingCats
      .filter((c) => c && c.id && standardIds.has(c.id))
      .map((c) => c.id)
  );

  // Находим недостающие стандартные категории
  const newCats = DEFAULT_CATEGORIES.filter(
    (cat) => cat.id && !existingStandardIds.has(cat.id)
  );

  if (newCats.length === 0) return false; // Все стандартные категории уже есть

  // Проверяем лимит: добавляем только столько, сколько поместится
  const availableSlots = MAX - existingCats.length;
  if (availableSlots <= 0) return false; // Лимит достигнут — ничего не добавляем

  const toAdd = newCats.slice(0, availableSlots);

  // Объединяем: существующие (с переименованиями, пользовательские) + недостающие
  const merged = [...existingCats, ...toAdd];
  writeCategoriesFor(email, merged);
  return true;
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(loadSession);
  const [error, setError] = useState(null);

  useEffect(() => {
    // При изменении сессии — очищаем ошибки
    setError(null);
  }, [currentUser]);

  /**
   * Регистрация нового пользователя.
   * @param {string} email
   * @param {string} password
   * @returns {{ ok: boolean; error?: string }}
   */
  const register = useCallback((email, password) => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    // Валидация
    if (trimmedPassword.length < 6) {
      return { ok: false, error: 'Пароль должен быть не менее 6 символов' };
    }

    const users = readUsers();
    const exists = users.some((u) => u.email === trimmedEmail);
    if (exists) {
      return { ok: false, error: 'Аккаунт с таким email уже существует' };
    }

    // Создаём пользователя (plain text — mock)
    writeUsers([...users, { email: trimmedEmail, password: trimmedPassword }]);

    // Добавляем 4 демо-идеи в личный каталог нового пользователя
    addDemoIdeasToUser(trimmedEmail);

    // Добавляем стандартные категории в личный каталог нового пользователя
    ensureDefaultCategories(trimmedEmail);

    // Авто-вход после регистрации
    const user = { email: trimmedEmail };
    saveSession(user);
    setCurrentUser(user);

    return { ok: true };
  }, []);

  /**
   * Вход пользователя.
   * @param {string} email
   * @param {string} password
   * @returns {{ ok: boolean; error?: string }}
   */
  const login = useCallback((email, password) => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    const users = readUsers();
    const found = users.find((u) => u.email === trimmedEmail);

    if (!found) {
      return { ok: false, error: 'Неверный email или пароль' };
    }

    if (found.password !== trimmedPassword) {
      return { ok: false, error: 'Неверный email или пароль' };
    }

    // Вход выполнен
    const user = { email: trimmedEmail };
    saveSession(user);
    setCurrentUser(user);

    return { ok: true };
  }, []);

  /**
   * Выход из аккаунта.
   */
  const logout = useCallback(() => {
    clearSession();
    setCurrentUser(null);
    setError(null);
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, error, register, login, logout, setError }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Хук для использования авторизации.
 * @returns {ReturnType<typeof AuthContext.Provider>}
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth должен использоваться внутри AuthProvider');
  }
  return ctx;
}

/**
 * Хук для миграции данных при первом входе.
 * Выполняет перенос идей и категорий из общего пула в namespace пользователя.
 * @param {string} email
 */
export function useMigration(email) {
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationReady, setMigrationReady] = useState(false);
  const [migrationError, setMigrationError] = useState(null);

  useEffect(() => {
    if (!email || isMigrating || migrationReady) return;

    setIsMigrating(true);

    try {
      // ─── Читаем данные пользователя ───
      const existingIdeas = readIdeasFor(email);

      // При каждом входе гарантируем наличие стандартных категорий.
      // ensureDefaultCategories безопасен: добавляет только недостающие,
      // сохраняет переименованные и пользовательские категории.
      ensureDefaultCategories(email);

      // При первом входе (флаг не установлен, идей нет) — создаём демо-набор
      if (!isMigrated(email) && (!Array.isArray(existingIdeas) || existingIdeas.length === 0)) {
        addDemoIdeasToUser(email);
      }

      setMigrated(email);
      setMigrationReady(true);
    } catch (err) {
      setMigrationError(err.message);
    } finally {
      setIsMigrating(false);
    }
  }, [email, isMigrating, migrationReady]);

  return { migrationReady, isMigrating, migrationError };
}
