import { Button } from '@/components/ui/button';
import IdeaCard from './IdeaCard.jsx';

export default function IdeaList({ ideas, onCreate, onOpen, categories }) {
  if (ideas.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[24px] border-2 border-ink bg-card px-6 py-14 text-center shadow-[6px_6px_0_#141414]">
        <h2 className="font-display text-[28px] leading-tight">Пока ни одной идеи</h2>
        <p className="max-w-[420px] text-[15px] text-muted-foreground">
          Запишите первую — она появится здесь и останется после перезагрузки.
        </p>
        <Button type="button" className="mt-2" onClick={onCreate}>
          Добавить первую идею
        </Button>
      </div>
    );
  }

  return (
    <ul className="idea-grid">
      {ideas.map((idea) => (
        <li key={idea.id} className="idea-grid-item">
          <IdeaCard idea={idea} onOpen={onOpen} categories={categories} />
        </li>
      ))}
    </ul>
  );
}
