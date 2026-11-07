import { redirect } from 'react-router';
import * as authService from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';

/**
 * Guard for the /login route: if the visitor already has a valid session,
 * send them straight to the app instead of showing the login form again.
 */
export async function redirectIfAuthenticated() {
  const { accessToken, setUser, clearAuth } = useAuthStore.getState();

  if (!accessToken) {
    return null;
  }

  try {
    // apiFetch refreshes an expired access token and retries on its own.
    const user = await authService.me();
    setUser(user);
    throw redirect('/');
  } catch (error) {
    if (error instanceof Response) throw error;
  }

  clearAuth();
  return null;
}
