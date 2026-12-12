import { useRef, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

function ideasWord(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) return 'идея';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'идеи';
  return 'идей';
}

/**
 * Возвращает inline-стили для цвета категории по имени токена.
 */
function categoryColorStyles(colorName) {
  if (!colorName) return {};

  // Насыщенные цвета: фон + текст ink
  if (colorName === 'secondary') {
    return { backgroundColor: '#3EC9BE', color: '#141414' };
  }
  if (colorName === 'tertiary') {
    return { backgroundColor: '#7C5CE0', color: '#FFFFFF' };
  }

  // Бледные оттенки карточек
  const map = {
    'card-sun': { bg: '#FFF3C4' },
    'card-lagoon': { bg: '#D6F2EB' },
    'card-iris': { bg: '#E6DFFA' },
    'card-coral': { bg: '#FFDFE0' },
    'card-peach': { bg: '#FFE8D6' },
    'card-sky': { bg: '#DCEAFB' },
  };

  const entry = map[colorName];
  if (!entry) return { color: '#141414' };

  return { backgroundColor: entry.bg, color: '#141414' };
}

/**
 * Фильтр-пилюли категорий в шапке.
 * Стрелки появляются только когда категории не помещаются.
 * Стрелки сдвигают контент, освободив для себя место.
 * Невошедшие категории полностью скрыты (без скролла).
 */
function CategoryFilters({ categories, ideas, activeFilter, onFilterChange }) {
  const containerRef = useRef(null);
  const scrollRef = useRef(null);
  const [showArrows, setShowArrows] = useState(false);

  // Фильтруем: показываем только категории, у которых есть хотя бы одна идея
  const usedIds = new Set();
  for (const idea of ideas) {
    const cids = idea.categoryIds;
    if (Array.isArray(cids)) {
      for (const cid of cids) {
        usedIds.add(cid);
      }
    }
  }

  const filtered = categories.filter((cat) => usedIds.has(cat.id));

  useEffect(() => {
    const container = containerRef.current;
    const scroll = scrollRef.current;
    if (!container || !scroll) return;

    const checkOverflow = () => {
      setShowArrows(scroll.scrollWidth > container.clientWidth);
    };

    checkOverflow();

    const observer = new ResizeObserver(checkOverflow);
    observer.observe(container);
    observer.observe(scroll);

    return () => observer.disconnect();
  }, []);

  const scrollBy = (dir) => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;

    const scrollLeft = scrollEl.scrollLeft;
    const clientWidth = scrollEl.clientWidth;
    const containerRect = scrollEl.getBoundingClientRect();
    const buttons = Array.from(scrollEl.querySelectorAll('button'));
    if (buttons.length === 0) return;

    const gap = 4;

    if (dir > 0) {
      // Стрелка вправо: ищем первую кнопку, скрытую справа
      for (const btn of buttons) {
        const btnRect = btn.getBoundingClientRect();
        const btnRight = btnRect.right - containerRect.left + scrollLeft;
        if (btnRight > clientWidth - gap) {
          scrollEl.scrollBy({ left: btnRight - (clientWidth - gap), behavior: 'smooth' });
          return;
        }
      }
    } else {
      // Стрелка влево: реверс — ищем ближайшую к видимой области кнопку слева
      for (let i = buttons.length - 1; i >= 0; i--) {
        const btn = buttons[i];
        const btnRect = btn.getBoundingClientRect();
        const btnLeft = btnRect.left - containerRect.left + scrollLeft;
        if (btnLeft < gap) {
          scrollEl.scrollBy({ left: btnLeft - gap, behavior: 'smooth' });
          return;
        }
      }
    }
  };

  if (categories.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="relative flex items-center gap-3 w-full min-w-0 max-sm:order-3 max-sm:w-full max-sm:justify-center"
    >
      {/* Стрелка влево */}
      {showArrows && (
        <button
          type="button"
          className="shrink-0 flex size-[28px] items-center justify-center rounded-full border-2 border-ink bg-card text-[16px] font-bold leading-none transition-transform hover:translate-x-[1px] hover:translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          style={{ filter: 'drop-shadow(2px 2px 0 #141414)' }}
          aria-label="Скроллить влево"
          onClick={() => scrollBy(-1)}
        >
          ‹
        </button>
      )}

      {/* Обёртка: visible для теней, внутри скролл */}
      <div className="overflow-visible flex-1 min-w-0">
        <div
          ref={scrollRef}
          className="flex items-center gap-2 overflow-x-auto scrollbar-hide"
          style={{ scrollPaddingInline: '4px', scrollBehavior: 'smooth' }}
        >
          <button
            type="button"
            className={`inline-flex h-6 shrink-0 items-center rounded-full border-2 border-ink bg-primary px-3 text-[12px] font-semibold transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none`}
            onClick={() => onFilterChange(null)}
            aria-pressed={activeFilter === null}
          >
            Все
          </button>

          {filtered.map((cat) => {
            const isActive = activeFilter === cat.id;
            const style = categoryColorStyles(cat.color);

            return (
              <button
                key={cat.id}
                type="button"
                className={`inline-flex h-6 shrink-0 items-center rounded-full border-2 border-ink px-3 text-[12px] font-semibold transition-transform hover:translate-x-[1px] hover:translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none`}
                style={{
                  ...style,
                  filter: isActive ? 'brightness(0.92)' : undefined,
                }}
                onClick={() => onFilterChange(isActive ? null : cat.id)}
                aria-pressed={isActive}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Стрелка вправо */}
      {showArrows && (
        <button
          type="button"
          className="shrink-0 flex size-[28px] items-center justify-center rounded-full border-2 border-ink bg-card text-[16px] font-bold leading-none transition-transform hover:translate-x-[1px] hover:translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          style={{ filter: 'drop-shadow(2px 2px 0 #141414)' }}
          aria-label="Скроллить вправо"
          onClick={() => scrollBy(1)}
        >
          ›
        </button>
      )}
    </div>
  );
}

export default function Header({ count, onCreate, categories, ideas, activeFilter, onFilterChange, currentUser, onLogout }) {
  return (
    <header className="relative z-10 mb-8 flex flex-col gap-4 w-full min-w-0 max-sm:items-stretch">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[32px] leading-none tracking-[-0.01em]">idea notes</h1>
          <span className="inline-flex h-6 items-center rounded-full border-2 border-ink bg-secondary px-3 text-[12px] font-semibold text-secondary-foreground">
            {count} {ideasWord(count)}
          </span>
          {currentUser && (
            <span className="inline-flex items-center gap-1 text-[13px] text-muted-foreground">
              <span className="max-w-[150px] truncate sm:max-w-[250px]">{currentUser.email}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-5 w-5 p-0 text-[14px] leading-none rounded-full"
                aria-label="Выйти"
                title="Выйти"
                onClick={onLogout}
              >
                ✕
              </Button>
            </span>
          )}
        </div>

        <Button type="button" onClick={onCreate}>
          Новая идея
        </Button>
      </div>

      <CategoryFilters
        categories={categories || []}
        ideas={ideas || []}
        activeFilter={activeFilter}
        onFilterChange={onFilterChange}
      />
    </header>
  );
}
