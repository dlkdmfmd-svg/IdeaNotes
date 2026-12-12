import { Card } from '@/components/ui/card';

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const TINTS = [
  ['sun', 'bg-card-sun'],
  ['lagoon', 'bg-card-lagoon'],
  ['iris', 'bg-card-iris'],
  ['coral', 'bg-card-coral'],
  ['peach', 'bg-card-peach'],
  ['sky', 'bg-card-sky'],
];

/**
 * Оттенок зависит только от id, поэтому он не меняется при перезагрузке,
 * сортировке и удалении соседних карточек.
 */
function tintFor(id) {
  let sum = 0;

  for (const char of id) {
    sum += char.charCodeAt(0);
  }

  return TINTS[sum % TINTS.length][1];
}

/**
 * Инлайн-стили для цвета категории.
 */
function categoryColorStyles(colorName) {
  if (!colorName) return { color: '#141414' };

  if (colorName === 'secondary') return { backgroundColor: '#3EC9BE', color: '#141414' };
  if (colorName === 'tertiary') return { backgroundColor: '#7C5CE0', color: '#FFFFFF' };

  const map = {
    'card-sun': '#FFF3C4',
    'card-lagoon': '#D6F2EB',
    'card-iris': '#E6DFFA',
    'card-coral': '#FFDFE0',
    'card-peach': '#FFE8D6',
    'card-sky': '#DCEAFB',
  };

  return { backgroundColor: map[colorName] || '#F1EBDD', color: '#141414' };
}

/**
 * Небольшие теги-таблетки категорий под описанием.
 * Показывать не больше MAX_SHOW штук.
 */
const MAX_SHOW = 3;

function CategoryTags({ categoryIds, categories }) {
  if (!categoryIds || categoryIds.length === 0) return null;

  const tags = categoryIds
    .map((cid) => categories?.find((c) => c.id === cid))
    .filter(Boolean)
    .slice(0, MAX_SHOW);

  if (tags.length === 0) return null;

  return (
    <div className="mt-1 flex flex-wrap gap-1.5">
      {tags.map((cat) => (
        <span
          key={cat.id}
          className="inline-flex h-5 items-center rounded-full border-2 border-ink px-2 text-[11px] font-semibold"
          style={categoryColorStyles(cat.color)}
        >
          {cat.name}
        </span>
      ))}
    </div>
  );
}

export default function IdeaCard({ idea, onOpen, categories }) {
  function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen(idea);
    }
  }

  return (
    <Card
      role="button"
      tabIndex={0}
      aria-label={`Открыть идею «${idea.title}»`}
      onClick={() => onOpen(idea)}
      onKeyDown={handleKeyDown}
      className={`w-full flex-1 min-h-[170px] cursor-pointer flex flex-col gap-2 rounded-[24px] border-2 border-ink bg-card p-5 text-card-foreground shadow-[6px_6px_0_#141414] transition-transform hover:translate-x-[2px] hover:translate-y-[2px] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none ${tintFor(idea.id)}`}
    >
      <h2 className="line-clamp-2 text-[19px] leading-snug font-bold [overflow-wrap:anywhere]">
        {idea.title}
      </h2>

      {idea.source ? (
        <p className="text-[12px] text-muted-foreground italic [overflow-wrap:anywhere]">
          Источник: {idea.source}
        </p>
      ) : null}

      {idea.body ? (
        <p className="line-clamp-3 text-[14px] leading-relaxed text-muted-foreground [overflow-wrap:anywhere] flex-1">
          {idea.body}
        </p>
      ) : (
        <p className="text-[14px] leading-relaxed text-muted-foreground italic flex-1">Без описания</p>
      )}

      <CategoryTags categoryIds={idea.categoryIds} categories={categories} />

      <time className="mt-auto pt-2 text-[12px] text-muted-foreground" dateTime={idea.createdAt}>
        {dateFormatter.format(new Date(idea.createdAt))}
      </time>
    </Card>
  );
}
