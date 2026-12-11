import { createApp, watch } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { router } from './router';
import { setUnauthorizedHandler } from './services/api';
import { getJwtExpiration, redirectExpiredSessionToLogin } from './services/session';
import { useAuthStore } from './stores/auth';
import './styles.css';

const pinia = createPinia();
const app = createApp(App).use(pinia).use(router);
const auth = useAuthStore(pinia);
const maximumTimerDelay = 2_147_483_647;
let expirationTimer: ReturnType<typeof setTimeout> | undefined;

function handleSessionExpiration(): void {
  void redirectExpiredSessionToLogin(router, auth);
}

function scheduleSessionExpiration(token: string | null): void {
  if (expirationTimer) clearTimeout(expirationTimer);
  expirationTimer = undefined;
  if (!token) return;

  const expiration = getJwtExpiration(token);
  if (expiration === null) return;

  const delay = expiration - Date.now();
  if (delay <= 0) {
    handleSessionExpiration();
    return;
  }

  expirationTimer = setTimeout(
    () => {
      if (auth.token !== token) return;
      const remaining = getJwtExpiration(token);
      if (remaining !== null && remaining - Date.now() > 0) scheduleSessionExpiration(token);
      else handleSessionExpiration();
    },
    Math.min(delay, maximumTimerDelay),
  );
}

setUnauthorizedHandler(handleSessionExpiration);
watch(() => auth.token, scheduleSessionExpiration, { immediate: true });

app.mount('#app');
