import { DiplomeApiClient, type AuthTokens } from '@diplome/api-client';

const accessTokenStorageKey = 'diplome.admin.token';
const refreshTokenStorageKey = 'diplome.admin.refresh-token';
let token = sessionStorage.getItem(accessTokenStorageKey);
let refreshToken = sessionStorage.getItem(refreshTokenStorageKey);
let unauthorizedHandler: (() => void) | null = null;
let tokensUpdatedHandler: ((tokens: AuthTokens) => void) | null = null;

export const api = new DiplomeApiClient(
  import.meta.env.VITE_API_BASE_URL ?? '/api',
  () => token,
  () => unauthorizedHandler?.(),
  () => refreshToken,
  (tokens) => {
    setApiTokens(tokens);
    tokensUpdatedHandler?.(tokens);
  },
);

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function setTokensUpdatedHandler(handler: ((tokens: AuthTokens) => void) | null): void {
  tokensUpdatedHandler = handler;
}

export function setApiTokens(tokens: AuthTokens | null): void {
  token = tokens?.jwt ?? null;
  refreshToken = tokens?.refreshToken ?? null;

  if (token) sessionStorage.setItem(accessTokenStorageKey, token);
  else sessionStorage.removeItem(accessTokenStorageKey);

  if (refreshToken) sessionStorage.setItem(refreshTokenStorageKey, refreshToken);
  else sessionStorage.removeItem(refreshTokenStorageKey);
}

export function getApiToken(): string | null {
  return token;
}

export function getApiRefreshToken(): string | null {
  return refreshToken;
}
