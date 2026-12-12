/**
 * Стартовый набор категорий — 8 тематических групп.
 * Цвета соответствуют DESIGN.md: бледные оттенки для фонов карточек,
 * насыщенные (`secondary`, `tertiary`) — для цветных тегов-пилюль.
 */

export const DEFAULT_CATEGORIES = [
  {
    id: 'cat-drawing',
    name: 'Рисование',
    color: 'card-lagoon',
    isDefault: true,
  },
  {
    id: 'cat-knitting',
    name: 'Вязание',
    color: 'card-coral',
    isDefault: true,
  },
  {
    id: 'cat-crafts',
    name: 'Рукоделие',
    color: 'card-peach',
    isDefault: true,
  },
  {
    id: 'cat-sculpting',
    name: 'Лепка',
    color: 'card-sky',
    isDefault: true,
  },
  {
    id: 'cat-photography',
    name: 'Фотография',
    color: 'card-iris',
    isDefault: true,
  },
  {
    id: 'cat-digital',
    name: 'Диджитал',
    color: 'card-sun',
    isDefault: true,
  },
  {
    id: 'cat-music',
    name: 'Музыка',
    color: 'secondary',
    isDefault: true,
  },
  {
    id: 'cat-reels',
    name: 'Рилсы/Контент',
    color: 'tertiary',
    isDefault: true,
  },
];

/**
 * Генерирует пользовательскую категорию с заданным цветом.
 * Если цвет не указан — автоматически выбирается первый доступный бледный оттенок.
 */
const AUTO_COLORS = [
  'card-sun', 'card-lagoon', 'card-iris', 'card-coral', 'card-peach', 'card-sky',
  'secondary', 'tertiary',
];

export function createUserCategory({ name, color }) {
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    color: color ?? AUTO_COLORS[0],
    isDefault: false,
  };
}
