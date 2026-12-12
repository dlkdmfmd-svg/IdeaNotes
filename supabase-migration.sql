-- ============================================================================
-- IdeaNotes: SQL-миграция
-- Версия: v2.1 (Supabase PostgreSQL, исправления)
-- Дата: 2026-12-12
--
-- Назначение: создание таблиц, RLS-политик, ограничений целостности и
-- функции для однократной инициализации демонстрационных данных.
--
-- Инструкция: скопировать весь текст в Supabase SQL Editor
-- (Dashboard → SQL Editor → New query → Paste → Run).
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. ТАБЛИЦЫ
-- ============================================================================

-- Категории пользователя: тематические группы для идей.
-- Каждая категория принадлежит одному пользователю (user_id).
CREATE TABLE public.categories (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID         NOT NULL,
  name       TEXT         NOT NULL,
  color      TEXT,
  is_default BOOLEAN      DEFAULT FALSE,
  created_at TIMESTAMPTZ  DEFAULT NOW(),
  updated_at TIMESTAMPTZ  DEFAULT NOW(),

  -- Внешний ключ на auth.users (доставляется Supabase)
  CONSTRAINT categories_user_id_fk FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Уникальность комбинации id + user_id (дополнительная защита)
  CONSTRAINT categories_id_user_id_unique UNIQUE (id, user_id),

  -- Название не может быть пустым (после удаления пробелов)
  CONSTRAINT categories_name_positive_length CHECK (char_length(btrim(name)) > 0)
);

-- Идеи пользователя: карточки идей каталога.
-- Каждая идея принадлежит одному пользователю (user_id).
CREATE TABLE public.ideas (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID         NOT NULL,
  title      TEXT         NOT NULL,
  body       TEXT         DEFAULT '',
  source     TEXT         DEFAULT '',
  is_demo    BOOLEAN      DEFAULT FALSE,
  created_at TIMESTAMPTZ  DEFAULT NOW(),
  updated_at TIMESTAMPTZ  DEFAULT NOW(),

  -- Внешний ключ на auth.users
  CONSTRAINT ideas_user_id_fk FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Уникальность комбинации id + user_id
  CONSTRAINT ideas_id_user_id_unique UNIQUE (id, user_id),

  -- Заголовок: от 1 до 120 символов (соответствует maxLength=120 в приложении)
  CONSTRAINT ideas_title_positive_length CHECK (char_length(btrim(title)) > 0),
  CONSTRAINT ideas_title_max_length      CHECK (char_length(title) <= 120),

  -- Источник: до 80 символов (соответствует maxLength=80 в приложении)
  -- NULL допустим (необязательное поле)
  CONSTRAINT ideas_source_max_length CHECK (source IS NULL OR char_length(source) <= 80)
);

-- Связующая таблица «многие-ко-многим»: связь идей и категорий.
-- Составные внешние ключи с user_id обеспечивают принадлежность
-- идеи и категории одному пользователю на уровне БД.
CREATE TABLE public.idea_categories (
  idea_id      UUID NOT NULL,
  category_id  UUID NOT NULL,
  user_id      UUID NOT NULL,

  PRIMARY KEY (idea_id, category_id),

  -- Составной внешний ключ: связь (idea_id, user_id)
  CONSTRAINT idea_categories_fk_idea
    FOREIGN KEY (idea_id, user_id)
    REFERENCES public.ideas(id, user_id) ON DELETE CASCADE,

  -- Составной внешний ключ: связь (category_id, user_id)
  CONSTRAINT idea_categories_fk_category
    FOREIGN KEY (category_id, user_id)
    REFERENCES public.categories(id, user_id) ON DELETE CASCADE
);

-- Журнал инициализации пользователей.
-- Хранит отметку о том, что демо-данные были созданы для пользователя.
-- Гарантирует однократное заполнение при регистрации.
CREATE TABLE public.user_init (
  user_id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  seed_completed_at TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 2. RLS: включение
-- ============================================================================

ALTER TABLE public.categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ideas           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idea_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_init       ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. RLS: политики для categories
-- ============================================================================

CREATE POLICY categories_select_authenticated
  ON public.categories FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY categories_insert_authenticated
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY categories_update_authenticated
  ON public.categories FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY categories_delete_authenticated
  ON public.categories FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 4. RLS: политики для ideas
-- ============================================================================

CREATE POLICY ideas_select_authenticated
  ON public.ideas FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY ideas_insert_authenticated
  ON public.ideas FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY ideas_update_authenticated
  ON public.ideas FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY ideas_delete_authenticated
  ON public.ideas FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 5. RLS: политики для idea_categories
-- ============================================================================

CREATE POLICY idea_categories_select_authenticated
  ON public.idea_categories FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY idea_categories_insert_authenticated
  ON public.idea_categories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY idea_categories_delete_authenticated
  ON public.idea_categories FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 6. RLS: политика для user_init (только SELECT)
-- ============================================================================

CREATE POLICY user_init_select_authenticated
  ON public.user_init FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 7. ФУНКЦИИ: updated_at и seed_user_data
-- ============================================================================

-- Функция-триггер для обновления столбца updated_at при изменении записи.
-- SET search_path = '' предотвращает подмену схемы неавторизованным пользователем.
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Функция однократной инициализации демо-данных.
-- Вызывается из приложения после успешной регистрации (без параметров).
-- Использует auth.uid() для определения текущего пользователя.
-- При отсутствии авторизованного пользователя выбрасывает ошибку.
-- Атомарная: INSERT ON CONFLICT DO NOTHING + проверка.
-- Работает в рамках транзакции (вызывается внутри BEGIN...COMMIT).
CREATE OR REPLACE FUNCTION public.seed_user_data()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id  UUID;
  v_now      TIMESTAMPTZ;
  v_inserted INT;
BEGIN
  -- Проверка авторизации
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'seed_user_data: requires authenticated user';
  END IF;

  v_user_id := auth.uid();
  v_now     := NOW();

  -- Атомарная проверка: пытаемся вставить отметку, если уже есть — пропускаем
  INSERT INTO public.user_init (user_id, seed_completed_at)
  VALUES (v_user_id, v_now)
  ON CONFLICT (user_id) DO NOTHING
  RETURNING 1 INTO v_inserted;

  -- Если запись уже существовала — выходим (данные не создаём повторно)
  IF v_inserted IS NULL OR v_inserted = 0 THEN
    RETURN;
  END IF;

  -- ─── Стандартные категории (8 штук) ───
  INSERT INTO public.categories (user_id, name, color, is_default, created_at, updated_at)
  VALUES
    (v_user_id, 'Рисование',        'card-lagoon',  true, v_now, v_now),
    (v_user_id, 'Вязание',          'card-coral',   true, v_now, v_now),
    (v_user_id, 'Рукоделие',        'card-peach',   true, v_now, v_now),
    (v_user_id, 'Лепка',            'card-sky',     true, v_now, v_now),
    (v_user_id, 'Фотография',       'card-iris',    true, v_now, v_now),
    (v_user_id, 'Диджитал',         'card-sun',     true, v_now, v_now),
    (v_user_id, 'Музыка',           'secondary',    true, v_now, v_now),
    (v_user_id, 'Рилсы/Контент',    'tertiary',     true, v_now, v_now);

  -- ─── Демо-идеи (4 штуки, без связей с категориями) ───
  INSERT INTO public.ideas (user_id, title, body, is_demo, created_at, updated_at)
  VALUES
    (v_user_id,
     'Подкаст о забытых ремёслах',
     'Каждый выпуск — один мастер и одно почти исчезнувшее ремесло: плетение из бересты, ручная набойка, ковка гвоздей. Формат: 30 минут разговора и запись звука работы. Идея в том, чтобы слушатель слышал процесс, а не только рассказ о нём.',
     true,
     v_now - interval '1 day', v_now - interval '1 day'),

    (v_user_id,
     'Карта городских звуков',
     'Интерактивная карта, где жители отмечают характерные звуки своих районов: трамвай на повороте, рынок в субботу, вечерние птицы. Точка на карте + короткая аудиозапись. Задача — собрать звуковой портрет города, пока он не изменился.',
     true,
     v_now - interval '3 days', v_now - interval '3 days'),

    (v_user_id,
     'Дневник одной фотографии',
     'Фотограф каждый день публикует один снимок и одно предложение о том, что осталось за кадром. Никаких серий и подборок — только одна фотография в день в течение года. В конце получается книга из 365 кадров.',
     true,
     v_now - interval '6 days', v_now - interval '6 days'),

    (v_user_id,
     'Сериал из коротких анимаций про письма',
     'Каждая серия — 60 секунд: одно письмо, которое кто-то так и не отправил. Анимация строится вокруг текста и паузы перед ним. Идея в том, что неотправленное письмо говорит о человеке больше, чем отправленное.',
     true,
     v_now - interval '9 days', v_now - interval '9 days');
END;
$$;

-- ============================================================================
-- 8. ТРИГГЕРЫ: автоматическое обновление updated_at
-- ============================================================================

-- Триггер для таблицы ideas.
CREATE TRIGGER ideas_updated_at
  BEFORE UPDATE ON public.ideas
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Триггер для таблицы categories.
CREATE TRIGGER categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 9. ИНДЕКСЫ: оптимизация запросов
-- ============================================================================

CREATE INDEX ideas_user_id_created_at_idx
  ON public.ideas(user_id, created_at DESC);

CREATE INDEX categories_user_id_idx
  ON public.categories(user_id);

CREATE INDEX idea_categories_idea_id_idx
  ON public.idea_categories(idea_id);

CREATE INDEX idea_categories_category_id_idx
  ON public.idea_categories(category_id);

-- ============================================================================
-- 10. GRANT: минимальные права для authenticated
-- ============================================================================

-- Доступ к схеме public для authenticated.
GRANT USAGE ON SCHEMA public TO authenticated;

-- Чтение, вставка, обновление, удаление идей и категорий.
GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.ideas, public.categories
  TO authenticated;

-- Чтение и управление связями. Обновление не требуется — связи меняются
-- через DELETE + INSERT (при удалении/добавлении категории к идее).
GRANT SELECT, INSERT, DELETE
  ON public.idea_categories
  TO authenticated;

-- user_init: только чтение (записи создаёт функция seed_user_data).
GRANT SELECT
  ON public.user_init
  TO authenticated;

-- Явно исключаем доступ anon к пользовательским таблицам.
REVOKE ALL ON public.ideas, public.categories, public.idea_categories, public.user_init FROM anon, public;

-- ============================================================================
-- 11. EXECUTE для seed_user_data: только authenticated
-- ============================================================================

-- Отозвать EXECUTE у PUBLIC и anon.
REVOKE EXECUTE ON FUNCTION public.seed_user_data() FROM PUBLIC, anon;

-- Предоставить EXECUTE только authenticated.
GRANT EXECUTE ON FUNCTION public.seed_user_data() TO authenticated;

COMMIT;
