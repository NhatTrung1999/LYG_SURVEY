import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, MessageSquareText, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import { DecorativeIcons } from '@/components/common/DecorativeIcons';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { ApiError } from '@/services/api';
import * as authService from '@/services/auth.service';
import type { HrisFactory } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';

const FACTORIES = ['JAZ', 'JZS', 'LHG', 'LYG', 'LVL', 'LYM', 'LYV'] as const;

// "LYV12345" -> { factory: "LYV", userId: "12345" }
function parseAccount(account: string): { factory: HrisFactory; userId: string } | null {
  const match = account.match(/^([A-Za-z]{3})([A-Za-z0-9]+)$/);
  if (!match) return null;

  const factory = match[1].toUpperCase();
  const userId = match[2];

  if (!FACTORIES.includes(factory as HrisFactory)) return null;

  return { factory: factory as HrisFactory, userId };
}

const BACKEND_ERROR_KEYS: Record<string, string> = {
  'Account not found': 'login.accountNotFound',
  'Invalid password': 'login.wrongPassword',
  'Account is locked': 'login.accountLocked',
};

function getErrorMessage(error: unknown, t: TFunction) {
  if (error instanceof ApiError) {
    const key = BACKEND_ERROR_KEYS[error.message];
    if (key) return t(key);
  }
  return t('login.invalidCredentials');
}

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingSso, setIsCheckingSso] = useState(() => searchParams.has('ID'));

  // SSO handoff from the company portal: it redirects here with `?ID=` when
  // the user already picked the "Survey MGMT" tile from an authenticated
  // session there, so we skip the manual login form and sign them in directly.
  useEffect(() => {
    const id = searchParams.get('ID');
    if (!id) return;

    let cancelled = false;
    authService
      .loginByToken(id)
      .then((auth) => {
        if (cancelled) return;
        setAuth(auth);
        navigate('/', { replace: true });
      })
      .catch(() => {
        if (cancelled) return;
        toast.add({ title: t('login.ssoFailed'), type: 'error' });
        setIsCheckingSso(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const schema = z.object({
    account: z
      .string()
      .min(1, t('login.usernameRequired'))
      .refine((value) => parseAccount(value) !== null, {
        message: t('login.accountInvalid'),
      }),
    password: z.string().min(4, t('login.passwordMin')),
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { account: '', password: '' },
  });

  async function onSubmit(values: z.infer<typeof schema>) {
    const parsed = parseAccount(values.account);
    if (!parsed) return;

    setIsSubmitting(true);
    try {
      const auth = await authService.login({
        userId: parsed.userId,
        password: values.password,
        factory: parsed.factory,
      });
      setAuth(auth);
      navigate('/');
    } catch (error) {
      toast.add({ title: getErrorMessage(error, t), type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-svh overflow-hidden bg-blue-50 dark:bg-background lg:flex">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 -left-24 size-96 rounded-full bg-sky-300/30 blur-3xl dark:bg-sky-500/10" />
        <div className="absolute top-1/3 -right-40 size-128 rounded-full bg-cyan-300/25 blur-3xl dark:bg-cyan-500/10" />
        <div className="absolute -bottom-40 left-1/4 size-104 rounded-full bg-indigo-200/25 blur-3xl dark:bg-indigo-500/10" />
      </div>
      <DecorativeIcons className="text-sky-700/10" />

      <LanguageSwitcher className="absolute top-6 right-6 z-20 border-border bg-background text-foreground shadow-sm hover:bg-muted lg:top-10 lg:right-10" />

      <div className="relative flex w-full flex-col justify-between p-6 pt-20 sm:p-10 lg:w-3/5 lg:p-14 lg:pr-40 lg:pt-14">
        <div className="flex items-center gap-2 self-start rounded-full border bg-muted/60 py-1.5 pr-4 pl-1.5 text-sky-700 shadow-sm backdrop-blur-sm">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-600/30 ring-1 ring-sky-600/20 sm:size-9">
            <MessageSquareText className="size-4 sm:size-4.5" strokeWidth={1.5} />
          </span>
          <span className="text-lg font-bold tracking-tight sm:text-2xl">{t('login.brand')}</span>
        </div>

        <div className="relative mt-10 flex flex-col gap-4 lg:mt-0">
          <h1 className="bg-linear-to-br from-sky-700 to-sky-500 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl lg:text-5xl">
            {t('login.heroTitle')}
          </h1>
          <p className="text-base font-semibold text-foreground/80 sm:text-lg">{t('login.heroSubtitle')}</p>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            {t('login.heroDescription')}
          </p>
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md px-4 pb-10 sm:px-6 lg:absolute lg:top-1/2 lg:right-24 lg:mt-0 lg:-translate-y-1/2 lg:px-0 lg:pb-0">
        <div
          aria-hidden
          className="absolute inset-4 -z-10 rounded-3xl bg-sky-500/25 blur-2xl"
        />
        <div className="overflow-hidden rounded-2xl border bg-card shadow-xl">
          <div className="h-1.5 bg-linear-to-r from-sky-400 via-sky-600 to-blue-600" />
          <div className="p-10">
            {isCheckingSso ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <Loader2 className="size-6 animate-spin text-blue-600" />
                <p className="text-sm text-muted-foreground">{t('login.ssoChecking')}</p>
              </div>
            ) : (
              <>
                <div className="mb-8 flex flex-col items-center text-center">
                  <span className="mb-4 flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-600/30 ring-1 ring-sky-600/20">
                    <MessageSquareText className="size-5" strokeWidth={1.5} />
                  </span>
                  <h2 className="text-2xl font-bold tracking-tight">{t('login.welcomeBack')}</h2>
                  <p className="mt-2 text-sm text-muted-foreground">{t('login.trialNotice')}</p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        {...register('account')}
                        placeholder={t('login.username')}
                        aria-invalid={!!errors.account}
                        className="h-12 rounded-full px-5 pl-11"
                      />
                    </div>
                    {errors.account && (
                      <p className="pl-4 text-xs text-destructive">{errors.account.message}</p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        {...register('password')}
                        type={showPassword ? 'text' : 'password'}
                        placeholder={t('login.password')}
                        aria-invalid={!!errors.password}
                        className="h-12 rounded-full px-5 pl-11 pr-11"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        className="absolute top-1/2 right-4 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="pl-4 text-xs text-destructive">{errors.password.message}</p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-12 w-full gap-2 rounded-full bg-blue-600 text-base text-white shadow-md shadow-blue-600/25 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/30"
                  >
                    {t('login.submit')}
                    <ArrowRight className="size-4" />
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>

      <p className="relative z-10 pb-6 text-center text-xs text-muted-foreground lg:absolute lg:bottom-6 lg:left-1/2 lg:-translate-x-1/2 lg:pb-0">
        © {new Date().getFullYear()} Survey Management System
      </p>
    </div>
  );
}
