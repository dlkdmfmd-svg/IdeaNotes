import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import ConfirmDialog from './ConfirmDialog.jsx';

/**
 * Цветные точки-маркеры для категорий.
 */
function categoryDotStyles(colorName) {
  if (!colorName) return { backgroundColor: '#ccc' };
  if (colorName === 'secondary') return { backgroundColor: '#3EC9BE' };
  if (colorName === 'tertiary') return { backgroundColor: '#7C5CE0' };
  const map = {
    'card-sun': '#FFF3C4',
    'card-lagoon': '#D6F2EB',
    'card-iris': '#E6DFFA',
    'card-coral': '#FFDFE0',
    'card-peach': '#FFE8D6',
    'card-sky': '#DCEAFB',
  };
  return { backgroundColor: map[colorName] || '#F1EBDD' };
}

/**
 * Список чекбоксов категорий.
 */
function CategorySelector({ categories, selectedIds, onChange }) {
  if (!categories || categories.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <Label>Категории</Label>
      <div className="flex flex-wrap gap-3">
        {categories.map((cat) => {
          const checked = selectedIds.includes(cat.id);

          return (
            <div key={cat.id} className="flex items-center gap-2">
              <Checkbox
                id={`cat-${cat.id}`}
                checked={checked}
                onCheckedChange={(val) => {
                  if (val) {
                    onChange([...selectedIds, cat.id]);
                  } else {
                    onChange(selectedIds.filter((id) => id !== cat.id));
                  }
                }}
              />
              <label
                htmlFor={`cat-${cat.id}`}
                className="flex items-center gap-2 text-[14px] font-medium cursor-pointer select-none"
              >
                <span
                  className="inline-block h-3 w-3 rounded-full border-2 border-ink"
                  style={categoryDotStyles(cat.color)}
                />
                {cat.name}
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function IdeaModal({
  mode,
  idea,
  onSave,
  onClose,
  onDelete,
  categories = [],
}) {
  const isEdit = mode === 'edit';
  const initialTitle = idea?.title ?? '';
  const initialBody = idea?.body ?? '';
  const initialCategoryIds = idea?.categoryIds ?? [];
  const initialSource = idea?.source ?? '';

  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [categoryIds, setCategoryIds] = useState(initialCategoryIds);
  const [source, setSource] = useState(initialSource);
  const [titleTouched, setTitleTouched] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  const trimmedTitle = title.trim();
  const canSave = trimmedTitle.length > 0;
  const showTitleHint = titleTouched && !canSave;
  const isDirty =
    trimmedTitle !== initialTitle.trim() ||
    body.trim() !== initialBody.trim() ||
    (source ?? '') !== (initialSource ?? '') ||
    JSON.stringify([...categoryIds].sort()) !== JSON.stringify([...initialCategoryIds].sort());

  function requestClose() {
    if (saving) return;
    if (isDirty) setConfirmClose(true);
    else onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setTitleTouched(true);
    if (!canSave || saving) return;
    setSaving(true);
    try {
      await onSave({ title: trimmedTitle, body: body.trim(), categoryIds, source: source.trim() });
    } finally { setSaving(false); }
  }

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
      >
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="font-display text-[24px] leading-tight">
              {isEdit ? 'Идея' : 'Новая идея'}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {isEdit ? 'Просмотр и редактирование идеи' : 'Создание новой идеи'}
            </DialogDescription>
          </DialogHeader>

          <form inert={saving} onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="idea-title">Название</Label>
              <Input
                id="idea-title"
                autoFocus
                type="text"
                value={title}
                maxLength={120}
                autoComplete="off"
                placeholder="Коротко о сути"
                aria-invalid={showTitleHint}
                aria-describedby={showTitleHint ? 'idea-title-hint' : undefined}
                onChange={(event) => setTitle(event.target.value)}
                onBlur={() => setTitleTouched(true)}
              />
              {showTitleHint && (
                <p className="text-[12px] text-destructive" id="idea-title-hint">
                  Название обязательно — без него идею не сохранить.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="idea-body">Описание</Label>
              <Textarea
                id="idea-body"
                value={body}
                rows={6}
                placeholder="Необязательно: что это за идея и зачем она нужна"
                onChange={(event) => setBody(event.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="idea-source">Источник</Label>
              <Input
                id="idea-source"
                type="text"
                value={source}
                maxLength={80}
                autoComplete="off"
                placeholder="Необязательно: откуда появилась идея"
                onChange={(event) => setSource(event.target.value)}
              />
            </div>

            <CategorySelector
              categories={categories}
              selectedIds={categoryIds}
              onChange={setCategoryIds}
            />

            {isEdit && (
              <p className="text-[12px] text-muted-foreground">
                Создана {new Date(idea.createdAt).toLocaleDateString('ru-RU')}
              </p>
            )}

            <div className="flex items-center gap-2">
              {isEdit && (
                <Button type="button" variant="destructive" size="sm" onClick={onDelete}>
                  Удалить
                </Button>
              )}
              <span className="flex-1" />
              <Button type="button" variant="ghost" onClick={requestClose}>
                Отмена
              </Button>
              <Button type="submit" disabled={!canSave}>
                Сохранить
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {confirmClose && (
        <ConfirmDialog
          title="Закрыть без сохранения?"
          message="Введённый текст не сохранится."
          confirmLabel="Не сохранять"
          cancelLabel="Продолжить работу"
          onConfirm={onClose}
          onCancel={() => setConfirmClose(false)}
        />
      )}
    </>
  );
}
