import { createApp, watch } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { router } from './router';
import { api, setUnauthorizedHandler } from './services/api';
import { getJwtExpiration, redirectExpiredSessionToLogin } from './services/session';
import { useAuthStore } from './stores/auth';
import './styles.css';

const pinia = createPinia();
const app = createApp(App).use(pinia).use(router);
const auth = useAuthStore(pinia);
const maximumTimerDelay = 2_147_483_647;
const refreshLeadTime = 30_000;
let expirationTimer: ReturnType<typeof setTimeout> | undefined;
let redirectingToLogin = false;

function handleSessionExpiration(): void {
  if (redirectingToLogin) return;
  redirectingToLogin = true;
  void Promise.resolve(redirectExpiredSessionToLogin(router, auth))
    .catch(() => undefined)
    .finally(() => {
      redirectingToLogin = false;
    });
}

async function refreshSession(expectedToken: string | null): Promise<void> {
  if (auth.token !== expectedToken || !auth.refreshToken) {
    handleSessionExpiration();
    return;
  }

  const tokens = await api.refreshSession();
  if (!tokens && auth.token === expectedToken) handleSessionExpiration();
}

function scheduleSessionExpiration(token: string | null, refreshToken: string | null): void {
  if (expirationTimer) clearTimeout(expirationTimer);
  expirationTimer = undefined;
  if (!token) {
    if (refreshToken) void refreshSession(null);
    return;
  }

  const expiration = getJwtExpiration(token);
  if (expiration === null) return;

  const delay = expiration - Date.now() - (refreshToken ? refreshLeadTime : 0);
  if (delay <= 0) {
    void refreshSession(token);
    return;
  }

  expirationTimer = setTimeout(
    () => {
      if (auth.token !== token) return;
      const remaining = getJwtExpiration(token);
      if (remaining !== null && remaining - Date.now() > refreshLeadTime) {
        scheduleSessionExpiration(token, auth.refreshToken);
      } else if (auth.refreshToken) void refreshSession(token);
      else handleSessionExpiration();
    },
    Math.min(delay, maximumTimerDelay),
  );
}

setUnauthorizedHandler(handleSessionExpiration);
watch(
  () => [auth.token, auth.refreshToken] as const,
  ([token, refreshToken]) => scheduleSessionExpiration(token, refreshToken),
  { immediate: true },
);

app.mount('#app');
