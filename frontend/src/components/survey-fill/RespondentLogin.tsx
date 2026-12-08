import { Eye, EyeOff, Loader2, Lock, LogOut, User, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { loginErrorMessage, parseAccount } from '@/lib/account';
import { cn } from '@/lib/utils';
import * as authService from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';

/**
 * Sign-in gate for LYG APP surveys: the same account as the management
 * system (factory code + user id, e.g. LYV12345) and its password.
 */
export function RespondentLogin({
  surface,
  message,
  onSignedIn,
}: {
  surface: string;
  message?: string | null;
  onSignedIn?: () => void;
}) {
  const { t } = useTranslation();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = parseAccount(account);
    if (!parsed) {
      setError(account.trim() ? t('login.accountInvalid') : t('login.usernameRequired'));
      return;
    }
    if (!password) {
      setError(t('login.passwordMin'));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      setAuth(await authService.login({ ...parsed, password }));
      onSignedIn?.();
    } catch (err) {
      setError(loginErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={cn('rounded-2xl border p-6 shadow-sm', surface)}>
      <div className="mb-5 flex flex-col items-center text-center">
        <span className="mb-3 flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-sky-500 to-blue-600 text-white">
          <Lock className="size-5" />
        </span>
        <p className="text-lg font-semibold">{t('fill.login.title')}</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t('fill.login.desc')}</p>
      </div>
      <div className="mx-auto flex max-w-sm flex-col gap-3">
        <div className="relative">
          <User className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            placeholder={t('fill.login.accountPlaceholder')}
            autoComplete="username"
            autoFocus
            className="h-11 pl-10"
          />
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type={showPassword ? 'text' : 'password'}
            placeholder={t('login.password')}
            autoComplete="current-password"
            className="h-11 pr-10 pl-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={t('login.password')}
            className="absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {(error || message) && <p className="text-sm text-destructive">{error ?? message}</p>}
        <Button type="submit" disabled={submitting} className="h-11 bg-blue-600 text-white hover:bg-blue-700">
          {submitting && <Loader2 className="size-4 animate-spin" />}
          {t('fill.login.submit')}
        </Button>
      </div>
    </form>
  );
}

/** "Answering as LYV12345 · Name" bar with a way to switch account. */
export function RespondentBar({ surface }: { surface: string }) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  if (!user) return null;
  return (
    <div className={cn('flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm', surface)}>
      <UserRound className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate">
        {t('fill.login.signedInAs')}{' '}
        <span className="font-semibold">
          {user.factory}
          {user.userId}
        </span>
        {user.fullName && <span className="text-muted-foreground"> · {user.fullName}</span>}
      </span>
      <button
        type="button"
        onClick={clearAuth}
        className="flex shrink-0 items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
      >
        <LogOut className="size-3.5" />
        {t('fill.login.switchAccount')}
      </button>
    </div>
  );
}
