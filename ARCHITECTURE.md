# ARCHITECTURE.md — Архитектура приложения IdeaNotes

> Версия: v1.4
> Дата: 2026-11-22
> Основание: актуальный PRD.md и исходный код проекта

---

## 1. Обзор

IdeaNotes — одностраничное приложение (SPA) для записи и каталогизации идей. Работает локально в браузере, поддерживает клиентскую авторизацию (регистрация/вход/выход) без сервера. Данные сохраняются в `localStorage` браузера, каждый аккаунт имеет изолированный namespace.

**Ключевые принципы:**
- Один экран + модальные окна поверх него.
- Все данные проходят через единственную точку доступа (`storage.js`).
- Состояние разделено на два независимых хука: `useIdeas` (идеи) и `useCategories` (категории).
- Данные между вкладками синхронизируются через событие `storage`.
- Авторизация — mock без сервера: пароли в открытом виде, namespace-изоляция данных.

---

## 2. Структура приложения

### 2.1 Компоненты

Приложение состоит из одного экрана `App.jsx`, который собирает компоненты в единую структуру:

```
App.jsx
├── Toaster (sonner) — тосты-уведомления
├── Decorations — декоративные фигуры (не интерактивны)
├── Alert — баннер предупреждения о хранилище
├── Header — заголовок + счётчик + фильтр категорий
├── IdeaList — сетка карточек или пустое состояние
├── IdeaModal (×2) — создание / редактирование идеи
├── ConfirmDialog (×2) — подтверждение удаления, закрытие без сохранения
├── CategoryManager — управление категориями
└── Кнопка «☰ Категории» — фиксированная, открывает CategoryManager
```

**Компоненты экрана:**

| Компонент | Файл | Роль |
|---|---|---|
| `Header` | `src/components/Header.jsx` | Заголовок «idea notes», счётчик идей с русским склонением, кнопка «Новая идея», горизонтальная полоска фильтров категорий, блок currentUser (email + кнопка выхода ✕) |
| `IdeaList` | `src/components/IdeaList.jsx` | Отображает сетку карточек или экран «Пока ни одной идеи» |
| `IdeaCard` | `src/components/IdeaCard.jsx` | Карточка: название (до 2 строк), источник серым курсивом (только если заполнен), описание (до 3 строк), теги категорий (до 3), дата. Вся карточка кликабельна |
| `IdeaModal` | `src/components/IdeaModal.jsx` | Модальное окно создания/редактирования. Поля: название (обязательное, maxLength=120), описание, источник (необязательное, maxLength=80), чекбоксы категорий. Валидация + сохранение без черновика, подтверждение при закрытии с несохранёнными правками |
| `ConfirmDialog` | `src/components/ConfirmDialog.jsx` | Диалог подтверждения (удаление идеи, закрытие без сохранения). Использует Radix AlertDialog |
| `CategoryManager` | `src/components/CategoryManager.jsx` | Окно управления категориями: добавление с палитрой, inline-редактирование, изменение цвета, удаление (только пользовательские) |
| `Decorations` | `src/components/Decorations.jsx` | Декоративные фигуры по краям экрана. 6 фигур (квадрат, ромб, кольцо, звезда). Скрыты при ширине < 900 px |

**UI-компоненты shadcn/ui:**

| Компонент | Файл | Используется в |
|---|---|---|
| `Button` | `src/components/ui/button.jsx` | Все интерактивные элементы |
| `Input` | `src/components/ui/input.jsx` | Поля названий |
| `Textarea` | `src/components/ui/textarea.jsx` | Поле описания |
| `Label` | `src/components/ui/label.jsx` | Подписи полей |
| `Dialog` | `src/components/ui/dialog.jsx` | IdeaModal, CategoryManager |
| `AlertDialog` | `src/components/ui/alert-dialog.jsx` | ConfirmDialog |
| `Card` | `src/components/ui/card.jsx` | IdeaCard, пустое состояние |
| `Alert` | `src/components/ui/alert.jsx` | Баннер предупреждения |
| `Checkbox` | `src/components/ui/checkbox.jsx` | Выбор категорий |
| `Sonner` | `src/components/ui/sonner.jsx` | Тосты (sonner) |

### 2.2 Хуки (состояние и логика)

| Хук | Файл | Отвечает за |
|---|---|---|
| `useIdeas` | `src/useIdeas.js` | Состояние идей: начальный загруз из storage, CRUD, сортировка, демо-набор, удаление демо, синхронизация вкладок, баннер хранилища, блокировка записи до миграции |
| `useCategories` | `src/useCategories.js` | Состояние категорий: начальный загруз из storage, CRUD, лимит 11, синхронизация вкладок, блокировка записи до миграции |

**`useIdeas` — сигнатура:**

```js
useIdeas(currentUser: string | null, migrationReady: boolean = false)
```

| Параметр | Описание |
|---|---|
| `currentUser` | `{ email: string }` из контекста авторизации, или `null` для гостевого режима |
| `migrationReady` | `true`, когда миграция из общего пула завершена. До этого хук блокирует запись в namespace |

**`useCategories` — сигнатура:**

```js
useCategories(currentUser: string | null, migrationReady: boolean = false)
```

| Параметр | Описание |
|---|---|
| `currentUser` | `{ email: string }` из контекста авторизации, или `null` для гостевого режима |
| `migrationReady` | `true`, когда миграция из общего пула завершена. До этого хук блокирует запись в namespace |

**Почему `migrationReady`:** при первом входе авторизованного пользователя `useEffect` миграции выполняется асинхронно. Если `useIdeas` начнёт записывать в `ideas.v1:{email}` до переноса данных, пустой namespace перезапишет перенесённые идеи. Параметр `migrationReady` блокирует запись до завершения миграции.

**`useIdeas` — экспортируемый интерфейс:**

| Свойство / функция | Тип | Назначение |
|---|---|---|
| `ideas` | `Idea[]` | Отсортированный массив идей (новые сверху) |
| `storageWarning` | `string \| null` | `'unavailable'` / `'quota'` / `'dismissed'` / `null` |
| `addIdea({title, body, categoryIds, source})` | `Function` | Добавить идею |
| `updateIdea(id, {title, body, categoryIds, source})` | `Function` | Обновить идею |
| `removeIdea(id)` | `Function` | Удалить идею |
| `removeCategoryIdFromAllIdeas(categoryId)` | `Function` | Удалить categoryId из всех идей |
| `removeDemoIdeas()` | `Function` | Убрать демо-идеи |
| `adoptDemoIdeas()` | `Function` | Сделать демо обычными идеями |
| `dismissStorageWarning()` | `Function` | Скрыть баннер |

**`useCategories` — экспортируемый интерфейс:**

| Свойство / функция | Тип | Назначение |
|---|---|---|
| `categories` | `Category[]` | Массив категорий |
| `addCategory({name, color})` | `Function` | Добавить категорию (возвращает `false` при достижении лимита 11) |
| `renameCategory(id, name)` | `Function` | Переименовать |
| `updateCategoryColor(id, color)` | `Function` | Изменить цвет |
| `deleteCategory(id, onRemoveFromIdeas)` | `Function` | Удалить + вызвать колбэк для очистки categoryIds |

### 2.3 Хранилище и данные

| Модуль | Файл | Назначение |
|---|---|---|
| `storage` | `src/storage.js` | Единственная точка чтения/записи `localStorage`: проверка доступности, нормализация, загрузка демо-набора |
| `demoIdeas` | `src/data/demoIdeas.js` | 4 демо-идеи с `isDemo: true` |
| `defaultCategories` | `src/data/defaultCategories.js` | 8 стартовых категорий + функция `createUserCategory` |

---

## 3. Сущности данных

### 3.1 Схема

**Идея**

```
{
  id: "a1b2c3d4-e5f6-...",           // crypto.randomUUID()
  title: "Подкаст о забытых ремёслах",  // обязательное, trim, maxLength=120
  body: "Каждый выпуск — один мастер...",  // может быть пустым, trim
  createdAt: "2026-11-21T10:30:00.000Z",   // ISO-дата
  updatedAt: "2026-11-21T10:30:00.000Z",   // ISO-дата
  isDemo: false,                        // true у демо-идей
  ownerId: null,                        // зарезервировано для будущей авторизации, в v1 всегда null
  images: [],                           // зарезервировано для будущей загрузки картинок, в v1 всегда пустой
  categoryIds: ["cat-drawing", "cat-music"]  // массив id категорий
  source: "Гость"             // необязательное, trim, maxLength=80; нормализуется в '' если отсутствует
}
```

**Категория**

```
Стартовые категории (8 штук, ID — строковые префиксы):
{
  id: "cat-drawing",          // 'cat-drawing', 'cat-knitting', 'cat-crafts', ...
  name: "Рисование",
  color: "card-lagoon",
  isDefault: true
}

Пользовательские категории (UUID, через crypto.randomUUID()):
{
  id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  name: "Мой проект",
  color: "card-sun",
  isDefault: false
}
```

### 3.2 Связи

```
Идея ──────── «многие-ко-многим» ──────── Категория
    │                                         │
    │  через массив categoryIds               │  через id в categoryIds
    │                                         │
    └─────────────────────────────────────────┘
```

- Одна идея может быть в **0, 1 или нескольких** категориях.
- Одна категория может принадлежать **многим** идеям.
- При удалении категории её `id` выпадает из всех `categoryIds` идей (идеи не удаляются).
- Связь реализована через массив `categoryIds` в объекте идеи.

### 3.3 Структура данных (схема)

```
┌──────────────────────────────────────────────────────┐
│                    localStorage                       │
├──────────────────────────┬───────────────────────────┤
│  ключ: ideas.v1          │  ключ: categories.v1      │
│  массив объектов Idea    │  массив объектов Category │
├──────────────────────────┼───────────────────────────┤
│  [                        │  [                        │
│    {                      │    {                      │
│      id: "uuid",          │      id: "cat-drawing",   │
│      title: "...",        │      name: "Рисование",   │
│      body: "...",         │      color: "card-lagoon",│
│      createdAt: "...",    │      isDefault: true      │
│      updatedAt: "...",    │    },                     │
│      isDemo: false,       │    {                     │
│      ownerId: null,       │      id: "cat-knitting", │
│      images: [],          │      ...                 │
│      categoryIds: [       │  ]                       │
│        "cat-drawing"      │                          │
│      ]                    │                          │
│    }                     │                          │
│  ]                       │                          │
└──────────────────────────┴───────────────────────────┘
```

### 3.4 Детерминированные цвета карточек

Цвет карточки зависит только от `id` идеи. Функция `tintFor(id)` в `IdeaCard.jsx` суммирует коды символов `id` и выбирает один из 6 бледных оттенков по модулю 6:

```
sum = sum of char codes in id
tint = TINTS[sum % 6]  →  один из: sun, lagoon, iris, coral, peach, sky
```

Это гарантирует, что цвет не меняется при перезагрузке, сортировке и удалении соседних карточек.

---

## 4. Сценарий создания идеи

### 4.1 Полная цепочка от клика до сохранения

```
┌──────────────────────────────────────────────────────────────────────────┐
│                            КЛИК ПОЛЬЗОВАТЕЛЯ                               │
│                           «Новая идея» →                                  │
│               App.jsx: setDialog({ type: 'create' })                     │
└──────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                         IDEA MODAL (IdeaModal.jsx)                        │
│                                                                           │
│  Props: mode="create"                                                     │
│         categories=[...8 категорий...]                                    │
│         onSave=handleCreate (из App.jsx)                                  │
│         onClose=closeDialog                                             │
│                                                                           │
│  Внутреннее состояние:                                                    │
│    title = "" (пусто, autoFocus на поле)                                   │
│    body = ""                                                              │
│    categoryIds = [] (выбираются чекбоксами)                               │
│    titleTouched = false                                                   │
│                                                                           │
│  Пользователь вводит:                                                     │
│    title = "Подкаст о забытых ремёслах"                                   │
│    body = "Каждый выпуск — мастер..."                                     │
│    Выбирает: [✓ Рисование, ✓ Музыка]                                     │
│    → categoryIds = ["cat-drawing", "cat-music"]                          │
│                                                                           │
│  Нажимает «Сохранить» → handleSubmit(event):                              │
│    1. setTitleTouched(true)                                               │
│    2. canSave = title.trim().length > 0 → true                            │
│    3. onSave({ title, body, categoryIds })                               │
│       → вызывает handleCreate из App.jsx                                 │
└──────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                       HANDLE CREATE (App.jsx)                              │
│                                                                           │
│  handleCreate({ title, body, categoryIds })                               │
│    1. addIdea({ title, body, categoryIds })                               │
│       → вызывает useIdeas.addIdea                                        │
│    2. toast('Идея сохранена')                                             │
│       → sonner показывает тост внизу по центра                         │
│    3. closeDialog()                                                       │
│       → закрывает модалку «Новая идея»                                   │
└──────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                    USE IDEAS — addIdea (useIdeas.js)                      │
│                                                                           │
│  addIdea({ title, body, categoryIds })                                    │
│    1. createIdea({ title, body }) из storage.js:                          │
│       {                                                                   │
│         id: crypto.randomUUID(),                              ← UUID     │
│         title: "Подкаст о забытых ремёслах",                             │
│         body: "Каждый выпуск — мастер...",                               │
│         createdAt: "2026-11-21T10:30:00.000Z",                          │
│         updatedAt: "2026-11-21T10:30:00.000Z",                          │
│         isDemo: false,                                                   │
│         ownerId: null,                        ← зарезервировано          │
│         images: [],                           ← зарезервировано          │
│       }                                                                  │
│    2. setIdeas(prev => [{...idea, categoryIds}, ...prev])               │
│       → добавляет в начало массива (быстрый путь "новые сверху")          │
│       → categoryIds подставляется из формы                                │
│                                                                           │
│  Затем (в рендере useIdeas):                                              │
│    const sortedIdeas = [...ideas].sort((a, b) => b.createdAt             │
│                                          .localeCompare(a.createdAt));   │
│       → дополнительная сортировка по дате гарантирует порядок             │
│         даже при синхронизации из других вкладок                           │
└──────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌──────────────────────────────────────────────────────────────────────────┐
│           useEffect в useIdeas → writeIdeas → localStorage                │
│                                                                           │
│  useEffect(() => {                                                         │
│    writeIdeas(ideas);   // localStorage.setItem('ideas.v1', ...)          │
│  }, [ideas]);                                                             │
│                                                                           │
│  Записывает весь массив как JSON в localStorage:                          │
│    localStorage.setItem('ideas.v1', JSON.stringify([                      │
│      { id: "new-uuid", ..., categoryIds: ["cat-drawing", ...], ... },    │
│      { id: "demo-1", ..., isDemo: true, categoryIds: [], ... },          │
│      ...                                                                   │
│    ]));                                                                   │
└──────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                         РЕЗУЛЬТАТ ДЛЯ ПОЛЬЗОВАТЕЛЯ                          │
│                                                                           │
│  • Модалка «Новая идея» закрывается (React перестает рендерить)           │
│  • Появляется тост «Идея сохранена» (sonner)                              │
│  • Демо-идеи уже добавлены при регистрации, не спрашиваются повторно       │
│  • Новая идея — первая в списке (sort по createdAt убыв.)                │
│  • На карточке: название + описание + теги категорий + дата                │
│  • После F5: идея на месте (прочитана из ideas.v1:{email})                │
└──────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Описание каждого этапа

| Этап | Где происходит | Что делает | Входные данные | Выходные данные |
|---|---|---|---|---|
| **1. Открытие модалки** | `App.jsx` → `setDialog({ type: 'create' })` | Устанавливает состояние диалога | Клик по «Новая идея» | `IdeaModal` с mode="create" |
| **2. Ввод формы** | `IdeaModal.jsx` → локальный useState | title/body/source/categoryIds в локальном состоянии, без записи в глобальное | Ввод пользователя | title, body, source, categoryIds |
| **3. Валидация** | `IdeaModal.jsx` → `handleSubmit` | title.trim().length > 0, показать подсказку если пусто | title | canSave = true/false |
| **4. Отправка** | `IdeaModal.jsx` → `onSave({title, body, categoryIds, source})` | Вызывает колбэк App.jsx | title, body, categoryIds, source | Передаёт объект App.jsx |
| **5. Создание** | `App.jsx` → `handleCreate` + `storage.js` → `createIdea` | Генерирует UUID, ставит даты | title, body, categoryIds, source | Объект идеи с id, датами и source |
| **6. Обновление состояния** | `useIdeas.js` → `setIdeas(...)` | Добавляет в начало массива, сортирует | Объект идеи + categoryIds | Отсортированный массив |
| **7. Запись в localStorage** | `useIdeas.js` → `useEffect` + `writeIdeasFor` | JSON.stringify + localStorage.setItem | Весь массив идей | Данные сохранены в `ideas.v1:{email}` |
| **8. Закрытие модалки** | `App.jsx` → `closeDialog()` | Устанавливает dialog = null | — | Закрывает модалку |
| **9. Отображение** | `IdeaList.jsx` → `IdeaCard.jsx` | Рендерит карточки с цветовой детерминацией | Отсортированный массив | Карточки на экране |

---

## 4.3. Обработка поля `source` (Источник)

Поле `source` — необязательная строка (maxLength=80), которая хранит информацию о том, откуда появилась идея. Реализовано в v1.3.

### Цепочка передачи данных

```
IdeaModal.jsx (форма)
  │  Локальный state: source = idea?.source ?? ''
  │  Input: maxLength={80}, placeholder: "Необязательно: откуда появилась идея"
  │  Позиция: между полем "Описание" и "Категориями"
  │
  ▼
handleSubmit → onSave({ title, body, categoryIds, source: source.trim() })
  │
  ▼
App.jsx → handleCreate(values) → addIdea({ ...values })
  │
  ▼
useIdeas.js → addIdea({ title, body, categoryIds, source })
  │  createIdea({ title, body }) → storage.js
  │  → normalizeIdea() заполняет source: '' если отсутствует
  │  setIdeas([{ ...idea, categoryIds: categoryIds ?? [], source: source ?? '' }, ...prev])
  │
  ▼
useEffect → writeIdeas(ideas) → localStorage.setItem('ideas.v1', ...)

При редактировании (редактирование):
  IdeaModal → onSave → App.jsx → handleUpdate(id, values) → updateIdea(id, values)
  → setIdeas(prev.map(item => {
      if (item.id !== id) return item;
      return { ...normalized, source: typeof source === 'string' ? source : normalized.source, ... }
    }))
```

### Нормализация старых записей

| Файл | Функция | Поведение |
|---|---|---|
| `storage.js` | `normalizeIdea(idea)` | `source: typeof idea.source === 'string' ? idea.source : ''` |
| `useIdeas.js` | `normalizeIdeaWithCategories(idea)` | `source: typeof idea.source === 'string' ? idea.source : ''` |

- Старые записи без поля `source` получают `''` — это штатное поведение.
- Записи с нестроковым значением `source` также нормализуются в `''`.
- При синхронизации между вкладками (`storage`-ивент) нормализация применяется через `normalizeIdeaWithCategories`.

### Отображение на карточке

`IdeaCard.jsx`:
```jsx
{idea.source ? (
  <p className="text-[12px] text-muted-foreground italic">
    Источник: {idea.source}
  </p>
) : null}
```

Отображается серым курсивом под заголовком, только если `source` не пустая строка.

---

## 5. Фильтрация и отображение категорий

### 5.1 Фильтр в шапке (CategoryFilters)

| Шаг | Где | Что происходит |
|---|---|---|
| 1. Сбор usedIds | `Header.jsx` → `CategoryFilters` | Проходит по всем rawIdeas, собирает все categoryIds в Set |
| 2. Фильтрация | `Header.jsx` | Показывает в шапке только категории, у которых есть хотя бы одна идея |
| 3. ResizeObserver | `Header.jsx` → useEffect | Если категории не помещаются — появляются стрелки ‹ › |
| 4. Скролл | `Header.jsx` → scrollBy() | Стрелки прокручивают ленту на 140 px |

**Важно:** фильтр в шапке использует `rawIdeas` (все идеи без фильтрации), поэтому категория появляется в шапке сразу после создания первой идеи с этой категорией, даже если текущий фильтр её скрывает.

### 5.2 Теги на карточке (CategoryTags)

| Шаг | Где | Что происходит |
|---|---|---|
| 1. Маппинг | `IdeaCard.jsx` → `CategoryTags` | categoryIds идеи → поиск категорий по id |
| 2. Фильтрация | `IdeaCard.jsx` | Показывает не больше 3 тегов (MAX_SHOW = 3) |
| 3. Стили | `IdeaCard.jsx` → `categoryColorStyles` | Фон = цвет категории, текст = ink |

---

## 6. Особенности реализации

### 6.1 Безопасность данных

**Нормализация:** `normalizeIdea` в `storage.js` заполняет недостающие поля значениями по умолчанию. Старые записи без `categoryIds` (до v1.3) получают `[]` — это не ломает интерфейс.

**Валидация при чтении:** `isValidIdea` отбрасывает записи без `id` или `title`. Битый JSON даёт пустой массив вместо падения.

**Доступность хранилища:** `isStorageAvailable()` проверяет запись в приватном режиме. Если хранилище недоступно, приложение показывает баннер и продолжает работать с данными из памяти (до перезагрузки).

### 6.2 Синхронизация между вкладками

При открытии приложения в двух вкладках:

```
Вкладка A: localStorage.setItem('ideas.v1', ...)
    │
    │  ← браузер автоматически dispatch'ет событие 'storage'
    │     во всех других вкладках (текущая не получает)
    │
Вкладка B: useEffect в useIdeas слушает 'storage'
    │  window.addEventListener('storage', handleStorage)
    │
    ▼
Вкладка B: readIdeas() → setIdeas(next)
    │
    ▼
Вкладка B обновляется автоматически

Аналогично для категорий: CATEGORIES_STORAGE_KEY = 'categories.v1'.
```

### 6.3 Управление состоянием

Идеи и категории — **два независимых хука** с собственным состоянием, собственным useEffect для записи в storage и собственной синхронизацией по `storage`-ивенту. Они подключаются в `App.jsx` и обмениваются данными через props:

- `App` передаёт `categories` в `IdeaModal`, `IdeaList`, `Header`
- `App` передаёт `rawIdeas` в `Header` (для фильтрации) и `CategoryManager` (для удаления)
- Фильтрация идей происходит локально в `App.jsx`: `ideas = activeFilter ? rawIdeas.filter(...) : rawIdeas`

### 6.4 Радиус и геометрия теней

Тени категорий в шапке используют `filter: drop-shadow(2px 2px 0 #141414)` вместо `box-shadow` — так тень точно повторяет pill-форму кнопки (border-radius: 9999px). Для предотвращения обрезки теней скролл-контейнер обернут в `<div className="overflow-visible">`.

### 6.5 Авторизация (v1.4)

Клиентская имитация входа без сервера. Все данные хранятся в `localStorage`.

#### Компоненты

| Компонент | Файл | Назначение |
|---|---|---|
| `AuthProvider` | `src/auth-context.jsx` | Context с сессией, `register`, `login`, `logout` |
| `useAuth` | `src/auth-context.jsx` | Хук для доступа к сессии и функциям авторизации |
| `AuthScreen` | `src/components/AuthScreen.jsx` | Экран входа/регистрации с формами и валидацией |
| `useMigration` | `src/auth-context.jsx` | Хук миграции данных из общего пула в namespace пользователя |
| `addDemoIdeasToUser` | `src/auth-context.jsx` (внутренняя функция) | Создаёт 4 демо-идеи с уникальными ID и записывает в `ideas.v1:{email}` при регистрации нового пользователя |

#### Демо-идеи при регистрации

При регистрации нового аккаунта автоматически добавляются 4 демо-идеи:
1. `register(email, password)` создаёт пользователя
2. `addDemoIdeasToUser(email)` генерирует 4 демо-идеи из `demoIdeas.js`
3. Демо записываются в `ideas.v1:{email}` с `ownerId: email`
4. Демо сохраняются навсегда — пользователь удаляет их обычным удалением

Демо не добавляются повторно при последующих входах — они уже в namespace пользователя.

#### Схема данных

```
┌──────────────────────────────────────────────────────────────┐
│                    localStorage                               │
├──────────────────────────┬───────────────────────────────────┤
│  Ключи авторизации       │  Ключи namespace                  │
├──────────────────────────┼───────────────────────────────────┤
│  auth.v1                 │  ideas.v1:{email}                 │
│  users.v1                │  categories.v1:{email}            │
│  migrated.v1:{email}     │                                   │
│  demoProcessed.v1:{email}|                                   │
├──────────────────────────┼───────────────────────────────────┤
│  Общий пул (демо)        │                                   │
├──────────────────────────┤                                   │
│  ideas.v1 (демо)         │                                   │
└──────────────────────────┴───────────────────────────────────┘
```

#### Цепочка авторизации

```
Пользователь открывает App.jsx
  │
  ▼
<AppAuthProvider>
  │
  ▼
loadSession() → auth.v1
  │
  ├── Есть сессия → currentUser установлен → рендерим каталог
  │  ├── useIdeas(currentUser) → readIdeasFor(currentUser.email)
  │  ├── useCategories(currentUser) → readCategoriesFor(currentUser.email)
  │  └── Header → показывает currentUser.email + ✕
  │
  └── Нет сессии → currentUser = null → рендерим AuthScreen
     ├── Форма входа: email + пароль → useAuth.login()
     └── Форма регистрации: email + пароль + повтор → useAuth.register()
        ├── Создание записи в users.v1
        ├── Авто-вход + инициализация сессии
        └── useMigration(currentUser.email) → перенос из общего пула
```

#### Миграция

```
1. Проверка migrated.v1:email → если true, стоп
2. Проверка ideas.v1:email существует → если да, стоп
3. Чтение globalIdeas = readGlobalIdeas() (без суффикса :email)
4. Чтение globalCategories = readCategoriesFor(email) (общий пул)
5. Запись writeIdeasFor(email, nonDemoIdeas.map(i => ({...i, ownerId: email})))
6. Запись writeCategoriesFor(email, globalCategories)
7. setMigrated(email)
```

#### Синхронизация вкладок

- Неавторизованный: слушает `event.key === STORAGE_KEY` (общий ключ `ideas.v1`)
- Авторизованный: слушает `event.key === ${STORAGE_KEY}:${currentUser.email}` (только свой ключ)

#### Ограничения

- Пароли хранятся plain text (учебный mock без защиты)
- Нет защиты от брутфорса
- Нет синхронизации между устройствами
- Сессия сбрасывается при очистке localStorage
- Данные в приватном режиме удаляются при закрытии всех окон приватного просмотра

---

## 7. Ограничения и особенности

| Ограничение | Причина | Где проявляется |
|---|---|---|
| **Ограниченный объём localStorage** | Точный лимит зависит от браузера и условий хранения | Данные теряются при очистке истории; нет экспорта/импорта |
| **Однопользовательское** | Нет авторизации, `ownerId` всегда null | Данные не изолированы между пользователями |
| **Одна вкладка = одно состояние** | `useState` в хуках | Состояние инициализируется один раз; изменения в одной вкладке синхронизируются через `storage`-ивент |
| **Нет сервера** | Архитектура без сетевых запросов | Нет синхронизации между устройствами |
| **Демо-набор не подставляется повторно** | `loadIdeas()` проверяет `stored === null` | При очистке `ideas.v1` демо не восстанавливаются автоматически |
| **Лимит 11 категорий** | `MAX_CATEGORIES = 11` в `useCategories.js` | При попытке создать 12-ю — toast-уведомление, но интерфейс не блокируется |
| **Декор скрыт на < 900 px** | CSS `@media max-[899px]:hidden` | На мобильных экранах декор не отображается |
| **Не более 3 тегов на карточке** | `MAX_SHOW = 3` в `IdeaCard.jsx` | Остальные категории идеи скрыты |
| **Темная тема не поддерживается** | `sonner.jsx` — тема всегда светлая | `next-themes` установлен, но не используется |

---

## 8. Возможные улучшения

> Все предложения находятся за пределами текущей версии и не являются частью v1.3. Реализация требует отдельного согласования.

### 8.1 Поиск и сортировка

**Проблема:** При большом количестве идей (50+) список становится труднее сканировать.

**Предложение:** Добавить поле поиска по названию и описанию (`src/components/Header.jsx`). Фильтрация через `toLowerCase().includes(query)`.

### 8.2 Экспорт и импорт JSON

**Проблема:** Данные привязаны к одному браузеру, нет бэкапа.

**Предложение:** Кнопка «Экспорт» в `CategoryManager` → `Blob` + `<a download="ideas.json">`. Импорт — `<input type="file">` + `JSON.parse`.

### 8.3 IndexedDB для картинок

**Проблема:** `localStorage` имеет ограниченный объём, нет поддержки изображений.

**Предложение:** Использовать `IndexedDB` (через библиотеку `idb`) для хранения изображений как blob. Поле `images[]` уже зарезервировано.

### 8.4 Авторизация

**Проблема:** Данные локальны и не изолированы.

**Предложение:** Добавить простую форму входа с `localStorage`-ключом по имени пользователя. Изменить ключ на `ideas.v1:{username}`. Хук `useIdeas` получает `username` как параметр.

### 8.5 Удаление тёмной темы

**Проблема:** `next-themes` установлен, но не используется. Тема всегда светлая.

**Предложение:** Убрать `next-themes` как зависимость, если тёмная тема не планируется.

### 8.6 Миграция версий

**Проблема:** Схема `ideas.v1` жёстко привязана к ключу.

**Предложение:** Добавить проверку `localStorage.__schema_version`. При несовпадении — запускать миграцию: добавить недостающие поля (как сейчас делает `normalizeIdea`), обновить ключ на новую версию.
