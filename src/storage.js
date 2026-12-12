import { createDemoIdeas } from './data/demoIdeas.js';
import { DEFAULT_CATEGORIES } from './data/defaultCategories.js';

export const STORAGE_KEY = 'ideas.v1';
export const CATEGORIES_STORAGE_KEY = 'categories.v1';

/** Ключ авторизации (текущая сессия). */
export const AUTH_STORAGE_KEY = 'auth.v1';
/** Ключ пользователей (зарегистрированные аккаунты). */
export const USERS_STORAGE_KEY = 'users.v1';
/** Префикс флага миграции: migrated.v1:{email} */
export const MIGRATED_KEY_PREFIX = 'migrated.v1:';
/** Глобальный маркер переноса глобального пула: globalMigrated.v1 — ключ владельца */
export const GLOBAL_MIGRATED_KEY = 'globalMigrated.v1';
/** Префикс флага обработки демо: demoProcessed.v1:{email} */
export const DEMO_PROCESSED_KEY_PREFIX = 'demoProcessed.v1:';

const PROBE_KEY = '__ideas_storage_probe__';

/**
 * Проверяет, можно ли вообще писать в localStorage: в приватном режиме
 * и при запрете сторонних данных обращение бросает исключение.
 */
export function isStorageAvailable() {
  try {
    localStorage.setItem(PROBE_KEY, '1');
    localStorage.removeItem(PROBE_KEY);
    return true;
  } catch {
    return false;
  }
}

function isValidIdea(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof value.id === 'string' &&
    typeof value.title === 'string'
  );
}

/**
 * Приводит запись к текущей схеме: заполняет недостающие поля значениями
 * по умолчанию, чтобы данные из старых версий не ломали интерфейс.
 */
export function normalizeIdea(idea) {
  const now = new Date().toISOString();

  return {
    id: idea.id,
    title: idea.title,
    body: typeof idea.body === 'string' ? idea.body : '',
    createdAt: typeof idea.createdAt === 'string' ? idea.createdAt : now,
    updatedAt: typeof idea.updatedAt === 'string' ? idea.updatedAt : now,
    isDemo: idea.isDemo === true,
    ownerId: typeof idea.ownerId === 'string' ? idea.ownerId : null,
    images: Array.isArray(idea.images) ? idea.images : [],
    categoryIds: Array.isArray(idea.categoryIds) ? idea.categoryIds : [],
    source: typeof idea.source === 'string' ? idea.source : '',
  };
}

/**
 * Читает каталог.
 * undefined — хранилище недоступно, null — ключа ещё нет (первый запуск),
 * массив — данные (битый JSON даёт пустой массив, чтобы приложение не падало).
 */
export function readIdeas() {
  let raw;

  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return undefined;
  }

  if (raw === null) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidIdea).map(normalizeIdea);
  } catch {
    return [];
  }
}

/** Возвращает false, если записать не удалось (например, переполнена квота). */
export function writeIdeas(ideas) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas));
    return true;
  } catch {
    return false;
  }
}

export function createIdea({ title, body }) {
  const now = new Date().toISOString();

  return normalizeIdea({
    id: crypto.randomUUID(),
    title: title.trim(),
    body: (body ?? '').trim(),
    createdAt: now,
    updatedAt: now,
    isDemo: false,
    ownerId: null,
    images: [],
  });
}

/**
 * Загружает каталог. Демо-набор подставляется только при самом первом запуске.
 * Если хранилище недоступно, демо отдаётся из памяти — приложение остаётся
 * работоспособным, а пользователь видит предупреждение.
 */
export function loadIdeas() {
  const stored = readIdeas();

  if (stored === undefined) return createDemoIdeas();
  if (stored !== null) return stored;

  const demoIdeas = createDemoIdeas();
  writeIdeas(demoIdeas);
  return demoIdeas;
}

/**
 * Читает каталог категорий.
 * undefined — хранилище недоступно, null — ключа ещё нет,
 * массив — данные (битый JSON даёт пустой массив).
 */
export function readCategories() {
  try {
    const raw = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string');
  } catch {
    return [];
  }
}

/** Возвращает false, если записать не удалось. */
export function writeCategories(categories) {
  try {
    localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
    return true;
  } catch {
    return false;
  }
}

/**
 * Загружает категории. Стартовый набор подставляется только при самом первом запуске.
 */
export function loadCategories() {
  const stored = readCategories();

  if (stored === undefined) return DEFAULT_CATEGORIES;
  if (stored !== null) return stored;

  const defaults = DEFAULT_CATEGORIES;
  writeCategories(defaults);
  return defaults;
}

/* ─── Функции для namespace (авторизация) ─── */

/**
 * Генерирует ключ localStorage для данных конкретного пользователя.
 * @param {'ideas' | 'categories'} kind — тип данных
 * @param {string} email — email пользователя
 * @returns {string}
 */
export function getUserStorageKey(kind, email) {
  const key = kind === 'ideas' ? STORAGE_KEY : CATEGORIES_STORAGE_KEY;
  return `${key}:${email}`;
}

/**
 * Читает идеи конкретного пользователя.
 * undefined — хранилище недоступно, null — ключа нет, массив — данные.
 */
export function readIdeasFor(email) {
  const key = getUserStorageKey('ideas', email);
  let raw;

  try {
    raw = localStorage.getItem(key);
  } catch {
    return undefined;
  }

  if (raw === null) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidIdea).map(normalizeIdea);
  } catch {
    return [];
  }
}

/** Записать идеи пользователя. */
export function writeIdeasFor(email, ideas) {
  try {
    const key = getUserStorageKey('ideas', email);
    localStorage.setItem(key, JSON.stringify(ideas));
    return true;
  } catch {
    return false;
  }
}

/**
 * Читает категории конкретного пользователя.
 * undefined — хранилище недоступно, null — ключа нет, массив — данные.
 */
export function readCategoriesFor(email) {
  const key = getUserStorageKey('categories', email);
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string');
  } catch {
    return [];
  }
}

/** Записать категории пользователя. */
export function writeCategoriesFor(email, categories) {
  try {
    const key = getUserStorageKey('categories', email);
    localStorage.setItem(key, JSON.stringify(categories));
    return true;
  } catch {
    return false;
  }
}

/**
 * Читает глобальный демо-набор (общий пул, без суффикса email).
 * undefined — хранилище недоступно, null — нет ключа, массив — данные.
 */
export function readGlobalIdeas() {
  let raw;

  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return undefined;
  }

  if (raw === null) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidIdea).map(normalizeIdea);
  } catch {
    return [];
  }
}

/**
 * Создаёт демо-набор для записи.
 */
export function createGlobalDemoIdeas() {
  return createDemoIdeas();
}

/**
 * Проверяет, есть ли в глобальном пуле демо-идеи.
 */
export function hasGlobalDemoIdeas() {
  const ideas = readGlobalIdeas();
  if (!Array.isArray(ideas)) return false;
  return ideas.some((idea) => idea.isDemo === true);
}

/**
 * Читает флаг миграции для пользователя.
 * @param {string} email
 * @returns {boolean}
 */
export function isMigrated(email) {
  try {
    const raw = localStorage.getItem(`${MIGRATED_KEY_PREFIX}${email}`);
    return raw === 'true';
  } catch {
    return false;
  }
}

/**
 * Устанавливает флаг миграции.
 * @param {string} email
 */
export function setMigrated(email) {
  try {
    localStorage.setItem(`${MIGRATED_KEY_PREFIX}${email}`, 'true');
  } catch {
    // игнорируем
  }
}

/**
 * Читает флаг обработки демо для пользователя.
 * @param {string} email
 * @returns {boolean}
 */
export function isDemoProcessed(email) {
  try {
    const raw = localStorage.getItem(`${DEMO_PROCESSED_KEY_PREFIX}${email}`);
    return raw === 'true';
  } catch {
    return false;
  }
}

/**
 * Устанавливает флаг обработки демо.
 * @param {string} email
 */
export function setDemoProcessed(email) {
  try {
    localStorage.setItem(`${DEMO_PROCESSED_KEY_PREFIX}${email}`, 'true');
  } catch {
    // игнорируем
  }
}
