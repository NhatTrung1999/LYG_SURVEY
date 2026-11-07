import { useAuthStore } from '@/stores/auth.store';

const API_URL = import.meta.env.VITE_API_URL;

/** Absolute URL of an API path, for things the browser loads itself (images). */
export function apiUrl(path: string) {
  return `${API_URL}${path}`;
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Endpoints that must not trigger a refresh-and-retry on 401 (a 401 there
// means wrong credentials / a dead refresh token, not an expired access token).
const NO_REFRESH_PATHS = ['/auth/login', '/auth/login-by-token', '/auth/refresh', '/auth/logout'];

let refreshing: Promise<string | null> | null = null;

/**
 * Gets a new access token with the refresh token; resolves to it, or null if
 * the session is really over. The access token only lives 30 minutes, so this
 * is what keeps someone working on a long form logged in.
 *
 * Only one refresh may run at a time: the backend rotates the refresh token
 * on every use, so a second refresh with the same token would be rejected
 * as revoked. Within this tab concurrent callers share one promise; across
 * tabs a Web Lock serializes them, and each tab re-reads localStorage first
 * in case another tab already refreshed.
 */
export function refreshAccessToken(failedToken: string | null): Promise<string | null> {
  refreshing ??= (async () => {
    try {
      const run = async () => {
        await useAuthStore.persist.rehydrate();
        const { accessToken, refreshToken, setAuth, clearAuth } = useAuthStore.getState();
        // Another tab (or an earlier call here) already got a new token.
        if (accessToken && accessToken !== failedToken) return accessToken;
        if (!refreshToken) return null;

        const response = await fetch(`${API_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!response.ok) {
          // 401 = refresh token expired / revoked: the session is over. Other
          // statuses (server down...) keep the tokens so a later retry can work.
          if (response.status === 401) clearAuth();
          return null;
        }
        const auth = await response.json();
        setAuth(auth);
        return auth.accessToken as string;
      };
      return navigator.locks ? await navigator.locks.request('auth-refresh', run) : await run();
    } catch {
      return null; // network error
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** fetch with the current access token; on 401 refreshes once and retries. */
async function authedFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const send = (accessToken: string | null) =>
    fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        // FormData (file uploads) must let the browser set the multipart boundary.
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...options.headers,
      },
    });

  const accessToken = useAuthStore.getState().accessToken;
  const response = await send(accessToken);
  if (response.status !== 401 || !accessToken || NO_REFRESH_PATHS.includes(path)) {
    return response;
  }

  const newToken = await refreshAccessToken(accessToken);
  return newToken ? send(newToken) : response;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await authedFetch(path, options);

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      (Array.isArray(data?.message) ? data.message[0] : data?.message) ??
      'Something went wrong';
    throw new ApiError(response.status, message);
  }

  return data as T;
}

/**
 * Downloads an authenticated file (Excel export, uploaded attachments) and
 * hands it to the browser as `fileName`. A plain <a href> can't send the
 * Bearer token, hence fetch + blob.
 */
export async function apiDownload(path: string, fileName: string): Promise<void> {
  const response = await authedFetch(path);
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(response.status, data?.message ?? 'Download failed');
  }

  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
