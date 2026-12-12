import { useState } from 'react';
import { useAuth } from '../auth-context';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

/**
 * Экран входа / регистрации.
 * Два режима: «Вход» и «Регистрация» — переключение вкладкой.
 */
export default function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setErrorLocal] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorLocal('');
    setIsSubmitting(true);

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();
    const trimmedConfirm = confirmPassword.trim();

    if (mode === 'register') {
      if (trimmedPassword !== trimmedConfirm) {
        setErrorLocal('Пароли не совпадают');
        setIsSubmitting(false);
        return;
      }
    }

    // Выполняем авторизацию (async — теперь через Supabase Auth)
    let result;
    try {
      if (mode === 'login') {
        result = await login(trimmedEmail, trimmedPassword);
      } else {
        result = await register(trimmedEmail, trimmedPassword);
      }

      if (!result.ok) {
        setErrorLocal(result.error);
      }
      // При ok — AuthProvider обновит currentUser, React перерисует
    } catch (err) {
      setErrorLocal(err.message || 'Произошла ошибка. Попробуйте ещё раз.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSwitch() {
    setMode(mode === 'login' ? 'register' : 'login');
    setErrorLocal('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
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
              {mode === 'login' ? 'Войдите в свой аккаунт' : 'Создайте новый аккаунт'}
            </p>
          </div>

          {/* Форма */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Email */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="auth-email">Email</Label>
              <Input
                id="auth-email"
                type="email"
                value={email}
                autoComplete="email"
                placeholder="you@example.com"
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {/* Пароль */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="auth-password">Пароль</Label>
              <Input
                id="auth-password"
                type="password"
                value={password}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder={mode === 'login' ? 'Введите пароль' : 'Минимум 6 символов'}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            {/* Повтор пароля (только регистрация) */}
            {mode === 'register' && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="auth-confirm">Повторите пароль</Label>
                <Input
                  id="auth-confirm"
                  type="password"
                  value={confirmPassword}
                  autoComplete="new-password"
                  placeholder="Повторите пароль"
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
            )}

            {/* Ошибка */}
            {error && (
              <p className="text-[12px] text-destructive">{error}</p>
            )}

            {/* Кнопка отправки */}
            <Button type="submit" disabled={isSubmitting} className="mt-2">
              {isSubmitting ? 'Проверяем…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
            </Button>
          </form>

          {/* Переключение режима */}
          <div className="text-center text-[13px]">
            {mode === 'login' ? (
              <>
                Нет аккаунта?{' '}
                <button
                  type="button"
                  className="text-primary underline underline-offset-4 hover:no-underline"
                  onClick={handleSwitch}
                >
                  Зарегистрироваться
                </button>
              </>
            ) : (
              <>
                Уже есть аккаунт?{' '}
                <button
                  type="button"
                  className="text-primary underline underline-offset-4 hover:no-underline"
                  onClick={handleSwitch}
                >
                  Войти
                </button>
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
