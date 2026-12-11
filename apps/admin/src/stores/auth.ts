import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { api, getApiToken, setApiToken } from '../services/api';
import { isJwtExpired } from '../services/session';

export const useAuthStore = defineStore('auth', () => {
  const storedToken = getApiToken();
  const token = ref<string | null>(storedToken && !isJwtExpired(storedToken) ? storedToken : null);
  const username = ref<string | null>(sessionStorage.getItem('diplome.admin.username'));
  const isAuthenticated = computed(() => Boolean(token.value));

  if (storedToken && !token.value) {
    setApiToken(null);
    username.value = null;
    sessionStorage.removeItem('diplome.admin.username');
  }

  async function login(user: string, password: string): Promise<void> {
    const jwt = await api.login(user, password);
    token.value = jwt;
    username.value = user;
    setApiToken(jwt);
    sessionStorage.setItem('diplome.admin.username', user);
  }

  function logout(): void {
    token.value = null;
    username.value = null;
    setApiToken(null);
    sessionStorage.removeItem('diplome.admin.username');
  }

  return { token, username, isAuthenticated, login, logout };
});
