import { useState, useEffect } from 'react';
import { useAuth } from '../auth-context';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

/**
 * Экран входа / регистрации / восстановления пароля.
 * Показывает сообщение об успешной смене пароля при showResetSuccess.
 */
export default function AuthScreen() {
  const {login,register,resetPassword,showResetSuccess,authMessage,dismissAuthMessage,dismissResetSuccess,requestAgain,setRequestAgain}=useAuth();
  const [mode,setMode]=useState(requestAgain?'forgot':'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setErrorLocal] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  useEffect(() => { if (requestAgain) setMode('forgot'); }, [requestAgain]);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorLocal('');
    setInfoMessage('');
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

    try {
      let result;
      if (mode === 'login') {
        result = await login(trimmedEmail, trimmedPassword);
      } else if (mode === 'register') {
        result = await register(trimmedEmail, trimmedPassword);
      } else {
        // mode === 'forgot'
        result = await resetPassword(trimmedEmail);
      }

      if (!result.ok) {
        setErrorLocal(result.error);
      } else if (mode === 'forgot') {
        setInfoMessage(
          'Если аккаунт с таким email существует, мы отправили ссылку для восстановления пароля.'
        );
        setEmail('');
        setPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      setErrorLocal('Произошла ошибка. Попробуйте ещё раз.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSwitch() {
    setRequestAgain(false); dismissResetSuccess(); dismissAuthMessage();
    setMode(mode === 'login' ? 'register' : 'login');
    setErrorLocal('');
    setInfoMessage('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
  }

  function handleForgotClick() {
    dismissResetSuccess(); dismissAuthMessage();
    setMode('forgot');
    setErrorLocal('');
    setInfoMessage('');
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
              {mode === 'login'
                ? 'Войдите в свой аккаунт'
                : mode === 'register'
                ? 'Создайте новый аккаунт'
                : 'Восстановление пароля'}
            </p>
          </div>

          {/* Сообщение об успешной смене пароля */}
          {showResetSuccess && (
            <p className="text-[14px] text-foreground text-center font-medium">
              Пароль успешно изменён. Войдите с новым паролем.
            </p>
          )}

          {/* Сообщение об ошибке ссылки (из authMessage) */}
          {authMessage && (
            <p className="text-[12px] text-destructive">{authMessage}</p>
          )}

          {/* Информационное сообщение (об отправке письма) */}
          {infoMessage && (
            <p className="text-[12px] text-foreground">{infoMessage}</p>
          )}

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

            {/* Пароль (не показываем в режиме восстановления) */}
            {mode !== 'forgot' && (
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
            )}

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

            {/* Сообщение об ошибке */}
            {error && (
              <p className="text-[12px] text-destructive">{error}</p>
            )}

            {/* Кнопка отправки */}
            <Button type="submit" disabled={isSubmitting} className="mt-2">
              {isSubmitting
                ? 'Отправляем…'
                : mode === 'login'
                ? 'Войти'
                : mode === 'register'
                ? 'Создать аккаунт'
                : 'Отправить ссылку'}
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
            ) : mode === 'register' ? (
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
            ) : (
              <>
                <button
                  type="button"
                  className="text-primary underline underline-offset-4 hover:no-underline"
                  onClick={handleSwitch}
                >
                  Вернуться ко входу
                </button>
              </>
            )}
          </div>

          {/* Ссылка «Забыли пароль?» (только на экране входа) */}
          {mode === 'login' && (
            <div className="text-center">
              <button
                type="button"
                className="text-[13px] text-muted-foreground underline underline-offset-4 hover:text-foreground"
                onClick={handleForgotClick}
              >
                Забыли пароль?
              </button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
