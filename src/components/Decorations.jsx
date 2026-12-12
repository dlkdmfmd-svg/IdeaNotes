/*
 * Декор: статичные фигуры по краям. Слой не перехватывает клики, не попадает
 * в порядок обхода и не перекрывает карточки — только украшает (DESIGN.md).
 */

const FIGURES = [
  { top: '10px', left: '10px', size: 12, rotate: -12, shape: 'square', color: 'bg-destructive' },
  { top: '4px', left: '46%', size: 10, rotate: 18, shape: 'diamond', color: 'bg-secondary' },
  { top: '2px', right: '22%', size: 16, shape: 'ring', color: 'text-ink' },
  { bottom: '18px', left: '16px', size: 14, rotate: -10, shape: 'diamond', color: 'bg-secondary' },
  { bottom: '8px', left: '42%', size: 10, rotate: 24, shape: 'square', color: 'bg-destructive' },
  { bottom: '34px', right: '14px', size: 18, shape: 'star', color: 'text-ink' },
];

function Figure({ figure }) {
  const { size, rotate, shape, color, ...position } = figure;
  const style = {
    ...position,
    width: `${size}px`,
    height: `${size}px`,
    transform: rotate ? `rotate(${rotate}deg)` : undefined,
  };

  if (shape === 'ring') {
    return <span className={`absolute rounded-full border-2 border-ink ${color}`} style={style} />;
  }

  if (shape === 'star') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={`absolute ${color}`}
        style={style}
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1"
      >
        <path d="M12 1.5l2.4 8.1 8.1 2.4-8.1 2.4L12 22.5l-2.4-8.1-8.1-2.4 8.1-2.4z" strokeLinejoin="round" />
      </svg>
    );
  }

  return <span className={`absolute rounded-[3px] border-2 border-ink ${color}`} style={style} />;
}

export default function Decorations() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none max-[899px]:hidden"
    >
      {FIGURES.map((figure, index) => (
        <Figure key={index} figure={figure} />
      ))}
    </div>
  );
}
