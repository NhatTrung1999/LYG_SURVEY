import type { TFunction } from 'i18next';
import { ApiError } from '@/services/api';
import type { HrisFactory } from '@/services/auth.service';

export const FACTORIES = ['JAZ', 'JZS', 'LHG', 'LYG', 'LVL', 'LYM', 'LYV'] as const;

// "LYV12345" -> { factory: "LYV", userId: "12345" }
export function parseAccount(account: string): { factory: HrisFactory; userId: string } | null {
  const match = account.trim().match(/^([A-Za-z]{3})([A-Za-z0-9]+)$/);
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

/** Translated message for a failed /auth/login call. */
export function loginErrorMessage(error: unknown, t: TFunction) {
  if (error instanceof ApiError) {
    const key = BACKEND_ERROR_KEYS[error.message];
    if (key) return t(key);
  }
  return t('login.invalidCredentials');
}
