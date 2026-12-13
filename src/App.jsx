import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider, useAuth } from './auth-context';
import { supabase } from './lib/supabase.js';
import Header from './components/Header.jsx';
import IdeaList from './components/IdeaList.jsx';
import IdeaModal from './components/IdeaModal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import CategoryManager from './components/CategoryManager.jsx';
import Decorations from './components/Decorations.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import ResetPasswordForm from './components/ResetPasswordForm.jsx';
import { useIdeas } from './useIdeas.js';
import { useCategories } from './useCategories.js';

/**
 * Основной каталог идей (внутри AuthProvider, currentUser уже установлен).
 */
function Catalog() {
  const { currentUser, logout } = useAuth();

  const { ideas: rawIdeas, addIdea, updateIdea, removeIdea,
    removeCategoryIdFromAllIdeas, status: ideasStatus } = useIdeas(currentUser);
  const { categories, addCategory, renameCategory, deleteCategory,
    status: categoriesStatus } = useCategories(currentUser);
  const statuses = [ideasStatus, categoriesStatus];

  const [dialog, setDialog] = useState(null);
  const [activeFilter, setActiveFilter] = useState(null);
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  // Блокировка повторной отправки формы на время сохранения
  const isSavingRef = useRef(false);
  function closeDialog() {
    setDialog(null);
  }

  // Фильтрация идей по выбранной категории
  useEffect(() => {
    if (activeFilter && !rawIdeas.some(idea => idea.categoryIds.includes(activeFilter))) {
      setActiveFilter(null);
    }
  }, [activeFilter, rawIdeas]);

  const ideas = activeFilter
    ? rawIdeas.filter((idea) => (idea.categoryIds ?? []).includes(activeFilter))
    : rawIdeas;

  async function save(action, success) {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    try {
      await action();
      toast(success);
      closeDialog();
    } catch (error) {
      toast(error.message === 'partial'
        ? 'Часть изменений могла сохраниться. Проверьте карточку и категории.'
        : 'Не удалось выполнить операцию. Проверьте подключение и повторите.');
    } finally {
      isSavingRef.current = false;
    }
  }

  async function handleCategoryDelete(id) {
    await deleteCategory(id);
    removeCategoryIdFromAllIdeas(id);
    setActiveFilter(filter => filter === id ? null : filter);
  }

  if (statuses.includes('error')) return <Loading failed />;
  if (statuses.includes('loading')) return <Loading />;

  return (
    <div className="app">
      <Toaster position="bottom-center" />
      <Decorations />
      {statuses.includes('stale') && (
        <Alert><AlertDescription>Не удалось обновить каталог. Данные могут быть устаревшими.</AlertDescription></Alert>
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
          onSave={values => save(() => addIdea(values), 'Идея сохранена')}
          categories={categories}
        />
      )}

      {dialog?.type === 'edit' && (
        <IdeaModal
          mode="edit"
          idea={dialog.idea}
          onClose={closeDialog}
          onSave={(values) => save(() => updateIdea(dialog.idea.id, values), 'Изменения сохранены')}
          onDelete={() => setDialog({ type: 'delete', idea: dialog.idea })}
          categories={categories}
        />
      )}

      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title="Удалить идею?"
          message={`«${dialog.idea.title}» будет удалена без возможности восстановления.`}
          confirmLabel="Удалить"
          onConfirm={() => save(() => removeIdea(dialog.idea.id), 'Идея удалена')}
          onCancel={() => setDialog({ type: 'edit', idea: dialog.idea })}
        />
      )}

      {confirmLogout && (
        <ConfirmDialog
          title="Выйти из аккаунта?"
          message="Данные останутся в вашем аккаунте. Для входа потребуется email и пароль."
          confirmLabel="Выйти"
          cancelLabel="Отмена"
          onConfirm={() => {
            logout().catch(() => toast('Не удалось выйти из аккаунта'));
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
        onAdd={addCategory}
        onRename={renameCategory}
        onDelete={handleCategoryDelete}
      />
    </div>
  );
}

function Loading({ failed = false }) {
  return (
    <div className="app flex min-h-[60vh] items-center justify-center">
      {failed ? (
        <Alert className="max-w-md">
          <AlertDescription>Не удалось загрузить каталог. Проверьте подключение и обновите страницу.</AlertDescription>
          <Button type="button" onClick={() => window.location.reload()}>Повторить</Button>
        </Alert>
      ) : <p className="text-[16px] text-muted-foreground">Загрузка каталога…</p>}
    </div>
  );
}

// SQL-функция создаёт демо-данные только при первой инициализации UUID.
function UserCatalog() {
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    let active = true;
    async function prepare() {
      const { error } = await supabase.rpc('seed_user_data');
      if (error) throw error;
      if (active) setStatus('ready');
    }
    prepare().catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, []);
  return status === 'ready' ? <Catalog /> : <Loading failed={status === 'error'} />;
}

export { Catalog };

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

/**
 * Внутри AuthProvider: решает, что рендерить — AuthScreen, ResetPasswordForm или каталог.
 */
function AppContent() {
  const { currentUser, loading, recoverySession, showResetSuccess } = useAuth();
  if (loading) return <Loading />;

  // При наличии recovery-сессии (PASSWORD_RECOVERY) показываем форму нового пароля
  if (recoverySession) {
    return <ResetPasswordForm />;
  }

  // После успешной смены пароля — показываем AuthScreen с сообщением
  if (showResetSuccess || !currentUser) {
    return <AuthScreen />;
  }

  return <UserCatalog key={currentUser.user.id} />;
}
