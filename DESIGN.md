---
version: alpha
name: Idea Notes
description: Neo-brutalist catalog for capturing creative ideas — warm paper, ink outlines, hard offset shadows, flat saturated color.
---

# Idea Notes — Design System

## Overview

**Idea Notes** — каталог идей для творческого человека, который работает один. Характер — смелый, тактильный, слегка рукодельный: интерфейс должен ощущаться как плотная бумага, на которой всё нарисовано толстым маркером и вырезано из цветной бумаги.

Аудитория — дизайнеры, авторы, разработчики, музыканты. Эмоция — энергия и ясность, а не корпоративная сдержанность. Основной экран — сетка карточек; главное действие — «Новая идея».

Три принципа:

1. **Всё обведено.** У каждой интерактивной поверхности — контур чернилами 2 px. Без контура элемент не читается как элемент.
2. **Свет не размывается.** Глубина — жёсткая тень-смещение. Никаких мягких теней, градиентов, стекла.
3. **Цвет — заливкой, текст — чернилами.** Насыщенные заливки несут роль, текст на них почти всегда чёрный (кроме фиолетового).

Заголовок приложения в интерфейсе — «idea notes», строчными. Название стиля — neo-brutalism.

Статус: согласовано 2026-11-11, применено в коде (этапы 1–3 [DESIGN-APPLICATION.md](./DESIGN-APPLICATION.md)).

## Colors

Палитра — тёплая бумага, чернила, четыре насыщенных акцента и два фоновых оттенка карточек. Роли жёсткие: жёлтый — единственное главное действие, бирюза — поддерживающие действия и успех, фиолетовый — метки и фокус, коралл — только разрушительное.

- **Paper (#F7F2E6):** тёплая бумага. Фон приложения.
- **Ink (#141414):** почти чёрный. Текст, контуры, тени, заливка тостов.
- **Surface (#FFFFFF):** белые поля и диалоги — предметы «на бумаге».
- **Primary / Sun (#F8E14C):** жёлтый. Одно главное действие на экран: «Новая идея», «Сохранить». Носитель бренда.
- **Secondary / Lagoon (#3EC9BE):** бирюза. Поддерживающие действия, успех, счётчик.
- **Tertiary / Iris (#7C5CE0):** фиолетовый. Метки, бейджи, кольцо фокуса. Контраст с белым ≈ 4.6:1 — допускается только для текста 14 px полужирного и крупнее.
- **Danger / Coral (#F3555D):** коралл. Только удаление и необратимые действия. Никогда не используется для «главной» кнопки.
- **Muted (#5F5A52):** серо-коричневый для описаний, дат, подсказок. Затемнён против прежнего `#6E6A63`: на бледных фонах карточек старый оттенок не дотягивал до AA.
- **Sun Tint (#FFF3C4):** бледный жёлтый фон карточки.
- **Lagoon Tint (#D6F2EB):** бледная мята.
- **Iris Tint (#E6DFFA):** бледная сирень.
- **Coral Tint (#FFDFE0):** бледный румянец.
- **Peach Tint (#FFE8D6):** бледный персик.
- **Sky Tint (#DCEAFB):** бледное небо.

Контраст: чернила на бумаге ≈ 16:1, на жёлтом ≈ 14:1, на бирюзе ≈ 9:1, на коралле ≈ 5:1 — везде AA и выше. На бледных фонах карточек чернила дают 14.3–16.6:1, а `muted` — 5.3–6.1:1. Оттенки `card-*` — только фоны: в кнопках, иконках и статусах они не используются.

```yaml
colors:
  ink: "#141414"
  paper: "#F7F2E6"
  surface: "#FFFFFF"
  primary: "#F8E14C"
  primary-foreground: "#141414"
  secondary: "#3EC9BE"
  secondary-foreground: "#141414"
  tertiary: "#7C5CE0"
  tertiary-foreground: "#FFFFFF"
  danger: "#F3555D"
  danger-foreground: "#141414"
  muted: "#5F5A52"
  border: "#141414"
  focus: "#7C5CE0"
  card-sun: "#FFF3C4"
  card-lagoon: "#D6F2EB"
  card-iris: "#E6DFFA"
  card-coral: "#FFDFE0"
  card-peach: "#FFE8D6"
  card-sky: "#DCEAFB"
```

## Typography

Два семейства и не больше трёх начертаний на экран.

- **Archivo Black** — только заголовки. Тяжёлый, плотный, с отрицательным трекингом; даёт «плакатность».
- **Inter** — всё остальное: описания, подписи, кнопки. Спокойный гротеск, читаемый в мелком кегле.

Заголовок карточки — Inter 600, а не Archivo: сетка из десятков карточек с плакатным шрифтом превращается в шум. Оба шрифта — открытые (OFL), подключаются самостоятельно: `@fontsource/archivo-black` и `@fontsource/inter` либо Google Fonts; системный стек — запасной на случай недоступности.

```yaml
typography:
  display:
    fontFamily: Archivo Black
    fontSize: 56px
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Archivo Black
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.2
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.06em
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
```

## Layout

Максимальная ширина контейнера — 1440 px, горизонтальные отступы контейнера — 32 px с каждой стороны. Внутренний ритм — 8 px (4 px для микро-правок). Каталог — флюидная сетка карточек с минимальной шириной карточки 280 px и зазором 20 px. Количество колонок меняется в зависимости от ширины экрана:

- **< 600 px** — 1 колонка (мобильные)
- **600–899 px** — 2 колонки (планшеты)
- **900–1299 px** — 3 колонки (узкий десктоп)
- **≥ 1300 px** — 4 колонки (широкие экраны)

Внутренние отступы карточек — 20 px, диалогов — 24 px.

Компоновка при смене оформления не меняется: шапка (название, счётчик, кнопка), сетка карточек, пустое состояние, модальные окна поверх.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  "2xl": 48px
  gutter: 20px
  card-padding: 20px
  container-max: 1440px
  container-padding: 32px
```

## Elevation & Depth

Глубина — **только жёсткая тень**: сплошная заливка чернилами, смещённая вправо-вниз, без размытия и без прозрачности. Мягких теней, свечений и градиентов нет.

- Карточка: `6px 6px 0 #141414`.
- Диалог: `8px 8px 0 #141414`.
- Кнопка и поле: `4px 4px 0 #141414`.
- Тост: `6px 6px 0 #141414`.

Нажатие — тактильное: элемент сдвигается к тени на 2 px (тень 2 px), в активном состоянии — на 4 px (тень 0). Наведение не меняет цвет заливки, а сдвигает элемент на 1–2 px.

## Shapes

Форма — **скруглённый прямоугольник с толстым контуром**. Радиусы: 12 px для полей, 16 px для кнопок, 24 px для карточек, диалогов и тостов, «таблетка» для бейджей и счётчика. Контур — 2 px чернилами у всех интерактивных элементов и поверхностей. Радиус 0 не используется; линии 1 px не используются.

```yaml
rounded:
  sm: 12px
  md: 16px
  lg: 24px
  full: 9999px
```

### Decoration

Декор — редкие геометрические фигуры по краям экрана. Он украшает, но не участвует в работе: не перехватывает клики, не попадает в порядок обхода, не перекрывает карточки и текст.

- Слой: `position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0`, контент — `position: relative; z-index: 1`.
- Разметка: `aria-hidden="true"`, без обработчиков событий.
- Фигуры: повёрнутый квадрат, ромб, четырёхлучевая звезда, кольцо.
- Количество: 6–8 на экран, размеры 10–22 px.
- Поворот: только у фигур, в пределах ±15°; интерфейсные элементы не наклоняются.
- Цвета: `ink` и не больше двух акцентов (`secondary`, `tertiary` или `danger`).
- Размещение: поля и углы, не поверх сетки карточек.
- Узкие экраны: при ширине меньше 900 px слой скрывается.
- Анимации нет: фигуры статичны.

## Components

Общее для всех: контур `2px solid {colors.ink}`, жёсткая тень, плоская заливка. Скругление и высота — по типу.

- **Кнопка.** Высота 44 px, горизонтальные отступы 18 px, `label-md`, тень 4/4. Primary — жёлтая, одно главное действие на экран. Secondary — бирюзовая, для поддерживающих действий. Ghost — прозрачная с контуром, для «Отмена». Danger — коралловая, только «Удалить». Нажатие сдвигает на 4 px и убирает тень.
- **Поле ввода и текстовая область.** Фон `surface`, контур 2 px, радиус 12 px, высота 44 px, текст `body-md`, плейсхолдер `muted`. Фокус — кольцо 3 px цвета `focus` с отступом 2 px, контур при этом не меняет толщину.
- **Карточка идеи.** Фон — один из бледных оттенков (`card-sun`, `card-lagoon`, `card-iris`, `card-coral`, `card-peach`, `card-sky`); оттенок выбирается детерминированно по `id` записи, чтобы цвет не менялся при перезагрузке и сортировке. Контур 2 px, радиус 24 px, внутренний отступ 20 px, тень 6/6. Заголовок `headline-md` (до 2 строк), описание `body-sm` цвета `muted` (до 3 строк), дата `caption` внизу. Вся карточка кликабельна, при наведении сдвигается на 2 px.
- **Диалог.** Фон `surface`, контур 2 px, радиус 24 px, отступ 24 px, тень 8/8, затемнение фона — `rgba(20,20,20,0.45)` без размытия.
- **Бейдж и счётчик.** «Таблетка», фон `secondary` или `tertiary`, текст `label-sm` чернилами (на фиолетовом — белым), высота 24 px.
- **Тост.** Фон `ink`, текст `paper`, радиус 16 px, тень 6/6, `body-sm`. Появляется внизу по центру.
- **Баннер предупреждения.** Фон `primary` (жёлтый), контур 2 px, текст чернилами, кнопка «Понятно» — ghost.
- **Пустое состояние.** Крупный заголовок `headline-lg`, текст `body-md` цвета `muted`, кнопка primary.
- **Фильтр категорий (горизонтальная полоска).** Расположен в шапке между названием и кнопкой «Новая идея». Кнопка «Все» — `bg-primary`, активная категория — та же заливка. Неактивные категории — бледный фон, соответствующий цвету. Стрелки `‹` и `›` появляются когда категории не помещаются — круглые кнопки `size-[28px]`, фон `card`, тень 2/2. При наведении — сдвиг 1/1. Прокрутка через `overflow-x-auto` (скроллбар скрыт). Тени кнопок реализованы через `filter: drop-shadow()` — не обрезаются overflow.
- **Тег категории на карточке.** «Таблетка» (`rounded-full`, высота 20 px), фон = цвет категории, текст `ink`, контур 2 px. Показывать не больше 3 тегов на карточке.
- **Чекбокс выбора категории.** Размер 18×18 px, радиус 4 px, контур 2 px, фон `card`. Галочка — SVG 12×12 px, stroke `ink`, width 2 px.
- **Категория в управлении.** Элемент списка: скруглённый прямоугольник `rounded-[12px]`, контур 2 px, тень 4/4, отступ 12 px. Название + бейдж «стартовая» если применимо. Кнопки действий: переименовать (inline), цвет (пипетка), удалить.

Для реализации на shadcn/ui: токены ложатся в CSS-переменные (`--background`, `--foreground`, `--primary`, `--border`, `--ring`, `--radius`), а контур 2 px и жёсткая тень задаются двумя утилитами — `border-2 border-ink` и `shadow-[4px_4px_0_#141414]` (у карточек и диалогов — 6 и 8 px).

```yaml
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 10px
    height: 44px
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.secondary-foreground}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 10px
    height: 44px
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 10px
    height: 44px
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.danger-foreground}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 10px
    height: 44px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 10px
    height: 44px
  card-sun:
    backgroundColor: "{colors.card-sun}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 20px
  card-lagoon:
    backgroundColor: "{colors.card-lagoon}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 20px
  card-iris:
    backgroundColor: "{colors.card-iris}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 20px
  card-coral:
    backgroundColor: "{colors.card-coral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 20px
  card-peach:
    backgroundColor: "{colors.card-peach}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 20px
  card-sky:
    backgroundColor: "{colors.card-sky}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 20px
  dialog:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: 24px
  badge:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.secondary-foreground}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 4px
    height: 24px
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: 10px
  alert:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
    padding: 16px
```

## Do's and Don'ts

- **Do** обводить каждый интерактивный элемент контуром 2 px цвета `ink`.
- **Do** использовать жёсткую тень без размытия — это единственный способ показать глубину.
- **Do** держать один primary-акцент на экран: жёлтая кнопка — только главное действие.
- **Do** писать текст на заливках чернилами; белый текст допустим только на фиолетовом.
- **Do** держать ритм 8 px и не опускать кегль ниже 12 px.
- **Do** красить карточки только бледными оттенками `card-*`: сетка различается цветом, но не рябит.
- **Do** держать декор за контентом: `aria-hidden`, `pointer-events: none`, отдельный слой под интерфейсом.
- **Don't** использовать градиенты, мягкие тени, размытие, стекло и прозрачности.
- **Don't** рисовать контуры 1 px — они «худеют» на экранах с высокой плотностью.
- **Don't** поворачивать карточки, кнопки и поля: наклон — язык плаката. Исключение — декоративные фигуры, не больше ±15°.
- **Don't** красить кораллом что-либо кроме удаления и ошибок.
- **Don't** смешивать больше трёх акцентных цветов в одном экране.
- **Don't** ставить насыщенный акцент фоном карточки — он конкурирует с главной кнопкой.
- **Don't** использовать фоновые оттенки `card-*` как заливку кнопок, иконок и статусов.
- **Don't** размещать декор поверх карточек и текста.
- **Don't** вводить второе декоративное семейство шрифтов или четвёртое начертание.
