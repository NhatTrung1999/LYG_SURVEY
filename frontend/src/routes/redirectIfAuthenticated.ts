import { redirect } from 'react-router';
import * as authService from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';

/**
 * Guard for the /login route: if the visitor already has a valid session,
 * send them straight to the app instead of showing the login form again.
 */
export async function redirectIfAuthenticated() {
  const { accessToken, refreshToken, setUser, setAuth, clearAuth } = useAuthStore.getState();

  if (!accessToken) {
    return null;
  }

  try {
    const user = await authService.me();
    setUser(user);
    throw redirect('/');
  } catch (error) {
    if (error instanceof Response) throw error;
  }

  if (refreshToken) {
    try {
      const auth = await authService.refresh(refreshToken);
      setAuth(auth);
      throw redirect('/');
    } catch (error) {
      if (error instanceof Response) throw error;
    }
  }

  clearAuth();
  return null;
}
