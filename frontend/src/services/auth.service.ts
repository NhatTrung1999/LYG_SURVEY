import { apiFetch } from './api';

export type HrisFactory = 'JAZ' | 'JZS' | 'LHG' | 'LYG' | 'LVL' | 'LYM' | 'LYV';

export interface AuthUser {
  userId: string;
  fullName: string;
  level: string | null;
  lock: number | null;
  factory: HrisFactory;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export function login(payload: {
  userId: string;
  password: string;
  factory: HrisFactory;
}) {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function refresh(refreshToken: string) {
  return apiFetch<AuthResponse>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
}

/** SSO handoff from the company portal — `id` is the raw `?ID=` query value. */
export function loginByToken(id: string) {
  return apiFetch<AuthResponse>('/auth/login-by-token', {
    method: 'POST',
    body: JSON.stringify({ id }),
  });
}

export function me() {
  return apiFetch<AuthUser>('/auth/me');
}
