import type { RouteLocationRaw, RouteMeta } from 'vue-router';

interface SessionRouter {
  readonly currentRoute: {
    readonly value: {
      readonly fullPath: string;
      readonly meta: RouteMeta;
    };
  };
  replace(to: RouteLocationRaw): Promise<unknown>;
}

interface SessionAuth {
  readonly isAuthenticated: boolean;
  logout(): void;
}

export function getJwtExpiration(token: string): number | null {
  const encodedPayload = token.split('.')[1];
  if (!encodedPayload) return null;

  try {
    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const padding = '='.repeat((4 - (base64.length % 4)) % 4);
    const payload: unknown = JSON.parse(atob(`${base64}${padding}`));
    if (!payload || typeof payload !== 'object' || !('exp' in payload)) return null;

    const expiration = payload.exp;
    return typeof expiration === 'number' && Number.isFinite(expiration) ? expiration * 1000 : null;
  } catch {
    return null;
  }
}

export function isJwtExpired(token: string, now = Date.now()): boolean {
  const expiration = getJwtExpiration(token);
  return expiration !== null && expiration <= now;
}

export function redirectExpiredSessionToLogin(
  router: SessionRouter,
  auth: SessionAuth,
): Promise<unknown> | null {
  if (!auth.isAuthenticated) return null;

  const currentRoute = router.currentRoute.value;
  const redirect = currentRoute.meta.public ? null : currentRoute.fullPath;
  const query: Record<string, string> = { session: 'expired' };
  if (redirect) query.redirect = redirect;

  auth.logout();
  return router.replace({ path: '/login', query });
}
