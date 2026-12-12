import { useEffect, useState, useCallback } from 'react';
import {
  CATEGORIES_STORAGE_KEY,
  loadCategories,
  readCategories,
  writeCategories,
  readCategoriesFor,
  writeCategoriesFor,
} from './storage.js';
import { createUserCategory } from './data/defaultCategories.js';

export const MAX_CATEGORIES = 11;

/**
 * Хук управления категориями.
 * @param {string | null} currentUser — { email: string } из контекста авторизации, или null
 * @param {boolean} [migrationReady=false] — true, когда миграция завершена
 * @returns {object}
 */
export function useCategories(currentUser = null, migrationReady = false) {
  // Состояние загрузки данных — блокирует запись до полной загрузки namespace.
  const [loadingData, setLoadingData] = useState(currentUser != null);

  // Инициализация состояния
  const initCategories = useCallback(() => {
    // Пока данные не загружены — возвращаем пустой массив
    if (loadingData) return [];

    if (currentUser) {
      const cats = readCategoriesFor(currentUser.email);
      return Array.isArray(cats) ? cats : [];
    }
    // Неавторизованный режим или миграция не завершена
    const stored = readCategories();
    if (stored === undefined) return []; // хранилище недоступно
    if (stored === null) return []; // ключа нет
    return stored;
  }, [currentUser, loadingData]);

  const [categories, setCategories] = useState(initCategories);

  // Загрузка данных из namespace пользователя при завершении миграции
  useEffect(() => {
    if (!currentUser || !migrationReady) return;

    const loadedCats = readCategoriesFor(currentUser.email);
    const data = Array.isArray(loadedCats) ? loadedCats : [];
    setCategories(data);
    setLoadingData(false);
  }, [currentUser, migrationReady]);

  // Запись в storage при изменении категорий
  useEffect(() => {
    // Не записываем, пока миграция не завершена И данные не загружены
    if (!migrationReady || loadingData) return;

    if (currentUser) {
      writeCategoriesFor(currentUser.email, categories);
    } else {
      writeCategories(categories);
    }
  }, [categories, currentUser, migrationReady, loadingData]);

  // Синхронизация между вкладками
  useEffect(() => {
    function handleStorage(event) {
      if (currentUser) {
        if (event.key !== `${CATEGORIES_STORAGE_KEY}:${currentUser.email}`) return;
      } else {
        if (event.key !== CATEGORIES_STORAGE_KEY) return;
      }
      if (currentUser) {
        const next = readCategoriesFor(currentUser.email);
        if (Array.isArray(next)) setCategories(next);
      } else {
        const next = readCategories();
        if (Array.isArray(next)) setCategories(next);
      }
    }

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [currentUser]);

  /** Добавить новую категорию. Возвращает true при успехе, false при достижении лимита. */
  function addCategory({ name, color }) {
    if (categories.length >= MAX_CATEGORIES) return false;
    const category = createUserCategory({ name, color });
    setCategories((prev) => [...prev, category]);
    return true;
  }

  /** Переименовать категорию. */
  function renameCategory(id, name) {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, name: name.trim() } : c)),
    );
  }

  /** Изменить цвет категории. */
  function updateCategoryColor(id, color) {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, color } : c)),
    );
  }

  /**
   * Удалить категорию.
   * При удалении id выпадает из categoryIds всех идей — они становятся «без категории».
   * @param {string} id
   * @param {Function} [onRemoveFromIdeas] — колбэк для удаления id из categoryIds всех идей
   */
  function deleteCategory(id, onRemoveFromIdeas) {
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (onRemoveFromIdeas && typeof onRemoveFromIdeas === 'function') {
      onRemoveFromIdeas(id);
    }
  }

  return {
    categories,
    addCategory,
    renameCategory,
    updateCategoryColor,
    deleteCategory,
  };
}
