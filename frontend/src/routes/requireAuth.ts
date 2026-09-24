import { redirect } from 'react-router';
import * as authService from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';

export async function requireAuth() {
  const { refreshToken, setUser, setAuth, clearAuth } = useAuthStore.getState();

  try {
    const user = await authService.me();
    setUser(user);
    return null;
  } catch {
    if (refreshToken) {
      try {
        const auth = await authService.refresh(refreshToken);
        setAuth(auth);
        return null;
      } catch {
        // fall through to redirect below
      }
    }
    clearAuth();
    throw redirect('/login');
  }
}
