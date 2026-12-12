import { useState, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider, useAuth, useMigration } from './auth-context';
import Header from './components/Header.jsx';
import IdeaList from './components/IdeaList.jsx';
import IdeaModal from './components/IdeaModal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import CategoryManager from './components/CategoryManager.jsx';
import Decorations from './components/Decorations.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import { useIdeas } from './useIdeas.js';
import { useCategories } from './useCategories.js';

/**
 * Основной каталог идей (внутри AuthProvider, currentUser уже установлен).
 */
function Catalog() {
  const { currentUser, logout } = useAuth();

  // Запускает миграцию данных из общего пула в namespace пользователя
  const { migrationReady, isMigrating, migrationError } = useMigration(currentUser.email);

  // currentUser уже установлен — передаём напрямую. activeUser = null во время миграции
  // приводил к записи в глобальный ключ ideas.v1 вместо ideas.v1:{email}.
  // migrationReady блокирует запись в namespace до завершения миграции.

  const {
    ideas: rawIdeas,
    addIdeas,
    addIdea,
    updateIdea,
    removeIdea,
    removeCategoryIdFromAllIdeas,
    removeDemoIdeas,
    adoptDemoIdeas,
    storageWarning,
    dismissStorageWarning,
    loadingData,
  } = useIdeas(currentUser, migrationReady);

  const {
    categories,
    addCategory,
    renameCategory,
    updateCategoryColor,
    deleteCategory,
  } = useCategories(currentUser, migrationReady);

  const [dialog, setDialog] = useState(null);
  const [activeFilter, setActiveFilter] = useState(null);
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  // Блокировка повторной отправки формы на время сохранения
  const isSavingRef = useRef(false);
  // Последняя успешная операция записи — для показа toast только один раз
  // при пакетных сохранениях (двойное нажатие «Сохранить»)
  const lastOpIdRef = useRef(null);

  function closeDialog() {
    setDialog(null);
  }

  // Фильтрация идей по выбранной категории
  const ideas = activeFilter
    ? rawIdeas.filter((idea) => (idea.categoryIds ?? []).includes(activeFilter))
    : rawIdeas;

  /**
   * Создать новую идею.
   * Форма закрывается только после успешной записи в localStorage.
   * Демо-идеи уже добавлены при регистрации, поэтому предложение «Оставить демо?» удалено.
   */
  async function handleCreate(values) {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    try {
      const result = await addIdea({ ...values });
      // Показываем toast только если это последняя операция в пакете
      if (lastOpIdRef.current === null || lastOpIdRef.current < result.opId) {
        lastOpIdRef.current = result.opId;
        toast('Идея сохранена');
        closeDialog();
      }
    } catch {
      toast('Не удалось сохранить идею. Попробуйте ещё раз.');
    } finally {
      isSavingRef.current = false;
    }
  }

  async function handleUpdate(id, values) {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    try {
      const result = await updateIdea(id, values);
      // Показываем toast только если это последняя операция в пакете
      if (lastOpIdRef.current === null || lastOpIdRef.current < result.opId) {
        lastOpIdRef.current = result.opId;
        toast('Изменения сохранены');
        closeDialog();
      }
    } catch {
      toast('Не удалось сохранить изменения. Попробуйте ещё раз.');
    } finally {
      isSavingRef.current = false;
    }
  }

  function handleDelete(id) {
    removeIdea(id);
    toast('Идея удалена');
    closeDialog();
  }

  function handleCategoryDelete(catId) {
    removeCategoryIdFromAllIdeas(catId);
    deleteCategory(catId);
  }

  const isStorageWarningVisible = storageWarning && storageWarning !== 'dismissed';
  const storageWarningText =
    storageWarning === 'unavailable'
      ? 'Браузер не разрешает сохранение данных. Идеи останутся только до перезагрузки страницы.'
      : 'Не удалось сохранить: хранилище браузера переполнено. Последние изменения могут пропасть после перезагрузки.';

  return (
    <>
      {isMigrating || loadingData ? (
        <div className="app flex min-h-[60vh] items-center justify-center">
          <p className="text-[16px] text-muted-foreground">Загрузка каталога…</p>
        </div>
      ) : migrationError ? (
        <div className="app flex min-h-[60vh] items-center justify-center">
          <Alert className="max-w-md">
            <AlertDescription>
              Не удалось загрузить данные: {migrationError}. Попробуйте перезастраниить страницу.
            </AlertDescription>
          </Alert>
        </div>
      ) : (
        <div className="app">
      <Toaster position="bottom-center" />
      <Decorations />

      {isStorageWarningVisible && (
        <Alert className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-3 bg-primary text-primary-foreground">
          <AlertDescription className="text-[14px] text-primary-foreground">
            {storageWarningText}
          </AlertDescription>
          <Button type="button" variant="ghost" size="sm" onClick={dismissStorageWarning}>
            Понятно
          </Button>
        </Alert>
      )}

      <Header
        count={ideas.length}
        onCreate={() => setDialog({ type: 'create' })}
        categories={categories}
        ideas={rawIdeas}
        activeFilter={activeFilter}
        onFilterChange={(filter) => {
          setActiveFilter(filter);
        }}
        currentUser={currentUser}
        onLogout={() => setConfirmLogout(true)}
      />

      <main className="content">
        <IdeaList
          ideas={ideas}
          onCreate={() => setDialog({ type: 'create' })}
          onOpen={(idea) => setDialog({ type: 'edit', idea })}
          categories={categories}
        />
      </main>

      {dialog?.type === 'create' && (
        <IdeaModal
          mode="create"
          onClose={closeDialog}
          onSave={handleCreate}
          categories={categories}
        />
      )}

      {dialog?.type === 'edit' && (
        <IdeaModal
          mode="edit"
          idea={dialog.idea}
          onClose={closeDialog}
          onSave={(values) => handleUpdate(dialog.idea.id, values)}
          onDelete={() => setDialog({ type: 'delete', idea: dialog.idea })}
          categories={categories}
        />
      )}

      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title="Удалить идею?"
          message={`«${dialog.idea.title}» будет удалена без возможности восстановления.`}
          confirmLabel="Удалить"
          onConfirm={() => handleDelete(dialog.idea.id)}
          onCancel={() => setDialog({ type: 'edit', idea: dialog.idea })}
        />
      )}

      {confirmLogout && (
        <ConfirmDialog
          title="Выйти из аккаунта?"
          message="Данные сохранятся в браузере. Для входа потребуется email и пароль."
          confirmLabel="Выйти"
          cancelLabel="Отмена"
          onConfirm={() => {
            logout();
            setConfirmLogout(false);
          }}
          onCancel={() => setConfirmLogout(false)}
        />
      )}

      {/* Кнопка «Управление категориями» — появляется после создания первой категории */}
      {categories.length > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="fixed bottom-6 right-6 h-11 rounded-[16px] border-2 border-ink bg-card px-4 text-[14px] font-semibold shadow-[4px_4px_0_#141414] transition-transform hover:translate-x-[1px] hover:translate-y-[1px] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none z-20"
          onClick={() => setShowCategoryManager(true)}
          aria-label="Управление категориями"
          title="Управление категориями"
        >
          ☰ Категории
        </Button>
      )}

      <CategoryManager
        categories={categories}
        ideas={rawIdeas}
        open={showCategoryManager}
        onClose={() => setShowCategoryManager(false)}
        onAdd={(params) => {
          addCategory(params);
          toast('Категория добавлена');
        }}
        onRename={(id, name) => {
          renameCategory(id, name);
        }}
        onColorChange={(id, color) => {
          updateCategoryColor(id, color);
        }}
        onDelete={(id) => {
          handleCategoryDelete(id);
        }}
      />
        </div>
      )}
    </>
  );
}

/**
 * Главный компонент приложения.
 * Проверяет авторизацию: если нет currentUser — показывает AuthScreen.
 * Если есть — оборачивает в AuthProvider и рендерит каталог.
 */
export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

/**
 * Внутри AuthProvider: решает, что рендерить — AuthScreen или каталог.
 */
function AppContent() {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return <AuthScreen />;
  }

  return <Catalog />;
}
