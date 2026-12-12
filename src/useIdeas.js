import { useEffect, useState, useCallback, useRef } from 'react';
import {
  STORAGE_KEY,
  createIdea,
  isStorageAvailable,
  readIdeas,
  writeIdeas,
  readIdeasFor,
  writeIdeasFor,
  readGlobalIdeas,
} from './storage.js';
import { toast } from 'sonner';

/**
 * Приводит идею к текущей схеме, добавляя categoryIds и source (задел под v1.3+).
 * Старые записи получают пустые значения — это норма.
 */
function normalizeIdeaWithCategories(idea) {
  return {
    ...idea,
    categoryIds: Array.isArray(idea.categoryIds) ? idea.categoryIds : [],
    source: typeof idea.source === 'string' ? idea.source : '',
  };
}

/**
 * Хук управления идеями.
 * @param {string | null} currentUser — { email: string } из контекста авторизации, или null
 * @param {boolean} [migrationReady=false] — true, когда миграция завершена
 * @returns {object}
 */
export function useIdeas(currentUser = null, migrationReady = false) {
  // Состояние загрузки данных — блокирует запись до полной загрузки namespace.
  // Инициализируется true для авторизованного пользователя, false для гостя.
  const [loadingData, setLoadingData] = useState(currentUser != null);

  // Инициализация состояния
  const initIdeas = useCallback(() => {
    // Пока данные не загружены — возвращаем пустой массив
    if (loadingData) return [];

    if (currentUser) {
      const ideas = readIdeasFor(currentUser.email);
      return Array.isArray(ideas) ? ideas.map(normalizeIdeaWithCategories) : [];
    }
    // Неавторизованный режим
    const stored = readIdeas();
    if (stored === undefined) return []; // хранилище недоступно — обрабатывается storageWarning
    if (stored === null) return []; // ключа нет
    return stored.map(normalizeIdeaWithCategories);
  }, [currentUser, loadingData]);

  const [ideas, setIdeas] = useState(initIdeas);
  const [storageWarning, setStorageWarning] = useState(() =>
    isStorageAvailable() ? null : 'unavailable',
  );

  // Загрузка данных из namespace пользователя при завершении миграции
  useEffect(() => {
    if (!currentUser || !migrationReady) return;

    const loadedIdeas = readIdeasFor(currentUser.email);
    const data = Array.isArray(loadedIdeas) ? loadedIdeas.map(normalizeIdeaWithCategories) : [];
    setIdeas(data);
    setLoadingData(false);
  }, [currentUser, migrationReady]);

  // Ref для очереди ожидающих промисов записи.
  // Храним массив, а не один промис, чтобы двойное нажатие «Сохранить»
  // не теряло первый промис и не вешало handleCreate навсегда.
  const pendingResolveRefs = useRef([]);
  // Счётчик операций записи для определения последней в пакете.
  const saveOpIdRef = useRef(0);
  // Последняя успешно записанная версия каталога — для отката при ошибке.
  // Инициализируется текущими данными при маунте и при смене currentUser.
  const previousIdeasRef = useRef(ideas);

  // Синхронизируем previousIdeasRef с текущим каталогом только при смене пользователя.
  // Не зависит от ideas — при каждом setIdeas эффект перезаписывал бы предыдущую версию,
  // и откат при ошибке записи стал бы бесполезным.
  useEffect(() => {
    previousIdeasRef.current = ideas;
  }, [currentUser]);

  /**
   * Запрашивает асинхронную запись. Возвращает объект с промисом и id операции.
   * Каждый промис получает уникальный id — это нужно для определения
   * последней операции в пакете (двойное нажатие «Сохранить»).
   * @returns {{ promise: Promise<void>; opId: number }}
   */
  function requestSave() {
    const opId = ++saveOpIdRef.current;
    let resolve, reject;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    pendingResolveRefs.current.push({ resolve, reject, opId });
    return { promise, opId };
  }

  // Запись в storage при изменении идей
  useEffect(() => {
    // Не записываем, пока миграция не завершена И данные не загружены
    if (!migrationReady || loadingData) return;

    let result;

    if (currentUser) {
      result = writeIdeasFor(currentUser.email, ideas);
    } else {
      result = writeIdeas(ideas);
    }

    if (result) {
      // Успешная запись — обновляем подтверждённую версию и резолвим промисы
      previousIdeasRef.current = ideas;

      const pendings = pendingResolveRefs.current;
      pendingResolveRefs.current = [];
      for (const p of pendings) {
        p.resolve();
      }

      // Обновляем storageWarning для неавторизованного режима
      if (!currentUser) {
        setStorageWarning((prev) => (prev === 'quota' ? null : prev));
      }
    } else {
      // Ошибка записи — откатываем каталог к последней подтверждённой версии,
      // сбрасываем маркер pending и рейектим все ожидающие промисы.
      // Откат происходит один раз за батч — useEffect вызывается один раз
      // для всех батчингнутых setState.
      setIdeas(previousIdeasRef.current);
      saveOpIdRef.current = 0;

      const pendings = pendingResolveRefs.current;
      pendingResolveRefs.current = [];
      for (const p of pendings) {
        p.reject(new Error('write'));
      }

      // Обновляем storageWarning для неавторизованного режима
      if (!currentUser) {
        setStorageWarning((prev) => prev ?? 'quota');
      }
    }
  }, [ideas, currentUser, migrationReady, loadingData]);

  // Две открытые вкладки не должны перетирать данные друг друга.
  useEffect(() => {
    function handleStorage(event) {
      if (currentUser) {
        // Авторизованный: слушаем только свой ключ
        if (event.key !== `${STORAGE_KEY}:${currentUser.email}`) return;
      } else {
        // Неавторизованный: слушаем общий ключ
        if (event.key !== STORAGE_KEY) return;
      }

      if (currentUser) {
        const next = readIdeasFor(currentUser.email);
        if (Array.isArray(next)) setIdeas(next.map(normalizeIdeaWithCategories));
      } else {
        const next = readIdeas();
        if (Array.isArray(next)) setIdeas(next.map(normalizeIdeaWithCategories));
      }
    }

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [currentUser]);

  /**
   * Создать новую идею.
   * @param {{ title: string; body: string; categoryIds: string[]; source: string }} values
   * @returns {Promise<{ hasDemo: boolean; opId: number }>} — промис успешной записи + hasDemo + opId
   */
  async function addIdea({ title, body, categoryIds, source }) {
    let idea;

    if (currentUser) {
      // Создаём вручную с ownerId
      const now = new Date().toISOString();
      idea = {
        id: crypto.randomUUID(),
        title: title.trim(),
        body: (body ?? '').trim(),
        createdAt: now,
        updatedAt: now,
        isDemo: false,
        ownerId: currentUser.email,
        images: [],
        categoryIds: categoryIds ?? [],
        source: typeof source === 'string' ? source : '',
      };
    } else {
      idea = createIdea({ title, body });
      idea.source = typeof source === 'string' ? source : '';
      idea.categoryIds = categoryIds ?? [];
    }

    setIdeas((prev) => [{ ...idea, categoryIds: idea.categoryIds ?? [], source: idea.source ?? '' }, ...prev]);

    // Проверяем, были ли демо-идеи (только для неавторизованного режима)
    let hasDemo = false;
    if (!currentUser) {
      hasDemo = ideas.some((i) => i.isDemo === true);
    }

    // Ждём успешной записи в localStorage
    const { promise, opId } = requestSave();
    await promise;
    return { hasDemo, opId };
  }

  /**
   * Обновить существующую идею.
   * @returns {Promise<{ opId: number }>} — промис успешной записи + opId
   */
  async function updateIdea(id, { title, body, categoryIds, source }) {
    const updatedAt = new Date().toISOString();

    setIdeas((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const normalized = normalizeIdeaWithCategories(item);
        return {
          ...normalized,
          title: title.trim(),
          body: body.trim(),
          updatedAt,
          categoryIds: categoryIds ?? item.categoryIds,
          source: typeof source === 'string' ? source : normalized.source,
          // Правка демо-идеи делает её собственной
          isDemo: false,
        };
      }),
    );

    const { promise, opId } = requestSave();
    await promise;
    return { opId };
  }

  function removeIdea(id) {
    setIdeas((prev) => prev.filter((item) => item.id !== id));
  }

  /**
   * Удаляет category id из categoryIds всех идей.
   * Вызывается при удалении категории.
   */
  function removeCategoryIdFromAllIdeas(categoryId) {
    setIdeas((prev) =>
      prev.map((idea) => {
        const cids = idea.categoryIds ?? [];
        if (cids.includes(categoryId)) {
          return { ...idea, categoryIds: cids.filter((id) => id !== categoryId) };
        }
        return idea;
      }),
    );
  }

  function removeDemoIdeas() {
    setIdeas((prev) => prev.filter((item) => !item.isDemo));
  }

  function adoptDemoIdeas() {
    setIdeas((prev) =>
      prev.map((item) => (item.isDemo ? { ...item, isDemo: false } : item)),
    );
  }

  function dismissStorageWarning() {
    setStorageWarning('dismissed');
  }

  /**
   * Пакетное добавление идей (для демо-переноса).
   * @param {Array} newIdeas
   * @returns {Promise<{ opId: number }>} — промис успешной записи + opId
   */
  async function addIdeas(newIdeas) {
    setIdeas((prev) => [...newIdeas, ...prev]);
    const { promise, opId } = requestSave();
    await promise;
    return { opId };
  }

  const sortedIdeas = [...ideas].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    ideas: sortedIdeas,
    addIdeas,
    addIdea,
    updateIdea,
    removeIdea,
    removeCategoryIdFromAllIdeas,
    removeDemoIdeas,
    adoptDemoIdeas,
    storageWarning,
    dismissStorageWarning,
    loadingData,
  };
}
