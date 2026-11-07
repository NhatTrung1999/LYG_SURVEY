import { redirect } from 'react-router';
import * as authService from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';

export async function requireAuth() {
  const { setUser, clearAuth } = useAuthStore.getState();

  try {
    // apiFetch already refreshes an expired access token and retries, so a
    // failure here means the session is really over.
    const user = await authService.me();
    setUser(user);
    return null;
  } catch {
    clearAuth();
    throw redirect('/login');
  }
}
