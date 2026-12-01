import { DiplomeApiClient } from '@diplome/api-client';

const storageKey = 'diplome.admin.token';
let token = sessionStorage.getItem(storageKey);

export const api = new DiplomeApiClient(
  import.meta.env.VITE_API_BASE_URL ?? '/api',
  () => token,
);

export function setApiToken(value: string | null): void {
  token = value;
  if (value) sessionStorage.setItem(storageKey, value);
  else sessionStorage.removeItem(storageKey);
}

export function getApiToken(): string | null {
  return token;
}
