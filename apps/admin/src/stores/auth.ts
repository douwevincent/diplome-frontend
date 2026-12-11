import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import {
  api,
  getApiRefreshToken,
  getApiToken,
  setApiTokens,
  setTokensUpdatedHandler,
} from '../services/api';
import { isJwtExpired } from '../services/session';

export const useAuthStore = defineStore('auth', () => {
  const storedToken = getApiToken();
  const storedRefreshToken = getApiRefreshToken();
  const token = ref<string | null>(storedToken);
  const refreshToken = ref<string | null>(storedRefreshToken);
  const username = ref<string | null>(sessionStorage.getItem('diplome.admin.username'));
  const isAuthenticated = computed(() => Boolean(token.value || refreshToken.value));

  if (storedToken && !storedRefreshToken && isJwtExpired(storedToken)) {
    token.value = null;
    setApiTokens(null);
    username.value = null;
    sessionStorage.removeItem('diplome.admin.username');
  }

  async function login(user: string, password: string): Promise<void> {
    api.discardSession();
    const tokens = await api.login(user, password);
    token.value = tokens.jwt;
    refreshToken.value = tokens.refreshToken;
    username.value = user;
    setApiTokens(tokens);
    sessionStorage.setItem('diplome.admin.username', user);
  }

  function logout(): void {
    api.discardSession();
    const currentRefreshToken = refreshToken.value;
    token.value = null;
    refreshToken.value = null;
    username.value = null;
    setApiTokens(null);
    sessionStorage.removeItem('diplome.admin.username');
    if (currentRefreshToken) {
      void api.logout(currentRefreshToken).catch(() => undefined);
    }
  }

  setTokensUpdatedHandler((tokens) => {
    token.value = tokens.jwt;
    refreshToken.value = tokens.refreshToken;
  });

  return { token, refreshToken, username, isAuthenticated, login, logout };
});
