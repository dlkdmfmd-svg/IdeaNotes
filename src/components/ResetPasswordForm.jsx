import { useState } from 'react';
import { useAuth } from '../auth-context';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

/**
 * Форма обновления пароля.
 * Отображается при восстановлении пароля через ссылку из email.
 * После успешного обновления — вызывает logout() и передаёт управление AuthProvider
 * (passwordResetSuccess → AuthScreen с сообщением).
 */
export default function ResetPasswordForm() {
  const {updateUserPassword,recoverySession,finishRecovery}=useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setErrorLocal] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorLocal('');

    if (newPassword !== confirmPassword) {
      setErrorLocal('Пароли не совпадают');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await updateUserPassword(newPassword);

      if (!result.ok) {
        setErrorLocal(result.error);
      } else {
        await finishRecovery(false);
      }
    } catch {
      setErrorLocal('Не удалось завершить восстановление. Проверьте вход с новым паролем.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRequestNewLink() {
    try {
      await finishRecovery(true);
    } catch {
      setErrorLocal('Не удалось выйти. Попробуйте ещё раз.');
    }
  }

  if (!recoverySession) {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-[400px] rounded-[24px] border-2 border-ink bg-card p-8 text-card-foreground shadow-[8px_8px_0_#141414]">
        <div className="flex flex-col gap-6">
          {/* Заголовок */}
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-[28px] leading-none tracking-[-0.01em]">
              idea notes
            </h1>
            <p className="text-[14px] text-muted-foreground">
              Введите новый пароль
            </p>
            <p className="text-[12px] text-muted-foreground">
              Аккаунт: {recoverySession.email}
            </p>
          </div>

          {/* Форма */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Новый пароль */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="reset-password">Новый пароль</Label>
              <Input
                id="reset-password"
                type="password"
                value={newPassword}
                autoComplete="new-password"
                placeholder="Минимум 6 символов"
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            {/* Повтор пароля */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="reset-confirm">Повторите пароль</Label>
              <Input
                id="reset-confirm"
                type="password"
                value={confirmPassword}
                autoComplete="new-password"
                placeholder="Повторите пароль"
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            {/* Ошибка */}
            {error && (
              <p className="text-[12px] text-destructive">{error}</p>
            )}

            {/* Кнопка отправки */}
            <Button type="submit" disabled={isSubmitting} className="mt-2">
              {isSubmitting ? 'Сохраняем…' : 'Сохранить пароль'}
            </Button>
          </form>

          {/* Подсказка */}
          <div className="text-center text-[13px] text-muted-foreground">
            Не подходит ссылка?{' '}
            <button
              type="button"
              className="text-primary underline underline-offset-4 hover:no-underline"
              onClick={handleRequestNewLink}
            >
              Запросить новую ссылку
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
