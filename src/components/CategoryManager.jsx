import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { MAX_CATEGORIES } from '../useCategories.js';

/**
 * Палитра доступных цветов для категорий.
 */
const COLOR_OPTIONS = [
  { value: 'card-sun', label: '☀ Солнце' },
  { value: 'card-lagoon', label: '✦ Лагуна' },
  { value: 'card-iris', label: '✦ Ирис' },
  { value: 'card-coral', label: '✦ Коралл' },
  { value: 'card-peach', label: '✦ Персик' },
  { value: 'card-sky', label: '✦ Небо' },
  { value: 'secondary', label: '◈ Бирюза' },
  { value: 'tertiary', label: '◈ Фиолет' },
];

/**
 * Цветные точки для предпросмотра цвета.
 */
function colorDot(colorName) {
  const styles = {
    'card-sun': '#FFF3C4',
    'card-lagoon': '#D6F2EB',
    'card-iris': '#E6DFFA',
    'card-coral': '#FFDFE0',
    'card-peach': '#FFE8D6',
    'card-sky': '#DCEAFB',
    'secondary': '#3EC9BE',
    'tertiary': '#7C5CE0',
  };
  return { backgroundColor: styles[colorName] || '#ccc' };
}

export default function CategoryManager({
  categories,
  ideas,
  open,
  onClose,
  onAdd,
  onRename,
  onDelete,
}) {
  const [busy, setBusy] = useState(false);
  const [editingColor, setEditingColor] = useState('');
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(COLOR_OPTIONS[0].value);

  // Inline-редактирование
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');

  // Диалог подтверждения удаления
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function handleAdd() {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (categories.length >= MAX_CATEGORIES) {
      toast('Достигнут лимит — можно создать не более 11 категорий');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      await onAdd({ name: trimmed, color: newColor });
      setNewName('');
      toast('Категория добавлена');
    } catch {
      toast('Не удалось добавить категорию. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  function startEdit(cat) {
    setEditingId(cat.id);
    setEditingName(cat.name);
    setEditingColor(cat.color);
  }

  async function saveEdit() {
    if (!editingId) return;
    const trimmed = editingName.trim();
    if (!trimmed) return;
    if (busy) return;
    setBusy(true);
    try {
      await onRename(editingId, trimmed, editingColor);
      setEditingId(null);
      toast('Категория изменена');
    } catch {
      toast('Не удалось изменить категорию. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingName('');
  }

  function confirmDelete(cat) {
    setDeleteTarget(cat);
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    if (busy) return;
    setBusy(true);
    try {
      await onDelete(deleteTarget.id);
      setDeleteTarget(null);
      toast('Категория удалена');
    } catch {
      toast('Не удалось удалить категорию. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  const usedCategoryIds = new Set(
    ideas.flatMap((idea) => idea.categoryIds ?? []),
  );

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle className="font-display text-[24px] leading-tight">
              Категории
            </DialogTitle>
            <DialogDescription className="sr-only">
              Управление тематическими категориями
            </DialogDescription>
          </DialogHeader>

          {/* Добавление новой */}
          <div className="flex items-end gap-2">
            <div className="flex-1 flex flex-col gap-1.5">
              <Label htmlFor="new-category-name">Новая категория</Label>
              <Input
                id="new-category-name"
                disabled={busy}
                value={newName}
                placeholder="Название"
                maxLength={40}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAdd();
                }}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Цвет</Label>
              <div className="flex flex-wrap gap-1 pt-1">
                {COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`h-6 w-6 rounded-full border-2 border-ink transition-transform active:translate-x-[1px] active:translate-y-[1px] active:shadow-none ${
                      newColor === opt.value
                        ? 'ring-[3px] ring-ring/50'
                        : 'shadow-[2px_2px_0_#141414] hover:translate-x-[1px] hover:translate-y-[1px]'
                    }`}
                    style={colorDot(opt.value)}
                    onClick={() => setNewColor(opt.value)}
                    aria-label={opt.label}
                  />
                ))}
              </div>
            </div>
            <Button type="button" onClick={handleAdd} disabled={busy || !newName.trim()}>
              +
            </Button>
          </div>

          {/* Список категорий */}
          <ul inert={busy} className="flex flex-col gap-2">
            {categories.map((cat) => {
              const isUsed = usedCategoryIds.has(cat.id);
              const isEditing = editingId === cat.id;

              return (
                <li
                  key={cat.id}
                  className="flex items-center gap-2 rounded-[12px] border-2 border-ink bg-card p-3 shadow-[4px_4px_0_#141414]"
                >
                  <span
                    className="inline-block h-4 w-4 shrink-0 rounded-full border-2 border-ink"
                    style={colorDot(isEditing ? editingColor : cat.color)}
                  />

                  {isEditing ? (
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex items-center gap-2">
                      <Input
                        value={editingName}
                        maxLength={40}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEdit();
                          if (e.key === 'Escape') cancelEdit();
                        }}
                        autoFocus
                        className="h-8 text-[14px]"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={saveEdit}
                        className="h-8 px-3 text-[12px]"
                      >
                        ✓
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={cancelEdit}
                        className="h-8 px-3 text-[12px]"
                      >
                        ✕
                      </Button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {COLOR_OPTIONS.map(opt => (
                          <button key={opt.value} type="button" aria-label={opt.label}
                            aria-pressed={editingColor === opt.value}
                            className="h-6 w-6 rounded-full border-2 border-ink aria-pressed:ring-2"
                            style={colorDot(opt.value)}
                            onClick={() => setEditingColor(opt.value)} />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <span className="flex-1 text-[14px] font-medium">
                      {cat.name}
                      {cat.isDefault && (
                        <span className="ml-2 text-[11px] text-muted-foreground">
                          (стартовая)
                        </span>
                      )}
                    </span>
                  )}

                  {!isEditing && (
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => startEdit(cat)}
                        className="h-7 px-2 text-[12px]"
                      >
                        Ред.
                      </Button>
                      {!cat.isDefault && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => confirmDelete(cat)}
                          className="h-7 px-2 text-[12px] text-destructive"
                        >
                          Уд.
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <DialogFooter>
            <Button variant="ghost" onClick={onClose}>
              Готово
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Подтверждение удаления */}
      {deleteTarget && (
        <AlertDialog open onOpenChange={() => setDeleteTarget(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Удалить категорию?</AlertDialogTitle>
              <AlertDialogDescription className="text-[15px]">
                Категория «{deleteTarget.name}» будет удалена. Все идеи потеряют
                привязку к этой категории.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={(event) => {
                  event.preventDefault();
                  executeDelete();
                }}
              >
                Удалить
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
