import { describe, expect, it, vi } from 'vitest';
import { getJwtExpiration, isJwtExpired, redirectExpiredSessionToLogin } from './session';

function tokenWithPayload(payload: Record<string, unknown>): string {
  return `header.${btoa(JSON.stringify(payload))}.signature`;
}

describe('session expiration', () => {
  it('reads the expiration date from a JWT', () => {
    const token = tokenWithPayload({ exp: 1_800_000_000 });

    expect(getJwtExpiration(token)).toBe(1_800_000_000_000);
    expect(isJwtExpired(token, 1_799_999_999_999)).toBe(false);
    expect(isJwtExpired(token, 1_800_000_000_000)).toBe(true);
  });

  it('clears the session and replaces the current page with login', async () => {
    const replace = vi.fn().mockResolvedValue(undefined);
    const logout = vi.fn();
    const router = {
      currentRoute: {
        value: {
          fullPath: '/diplomes?page=2',
          meta: {},
        },
      },
      replace,
    };

    await redirectExpiredSessionToLogin(router, { token: 'expired-token', logout });

    expect(logout).toHaveBeenCalledOnce();
    expect(replace).toHaveBeenCalledWith({
      path: '/login',
      query: {
        redirect: '/diplomes?page=2',
        session: 'expired',
      },
    });
  });
});
