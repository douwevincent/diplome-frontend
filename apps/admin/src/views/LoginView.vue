<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { AppIcon, BaseButton } from '@diplome/ui';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();
const username = ref('');
const password = ref('');
const showPassword = ref(false);
const loading = ref(false);
const error = ref('');
const sessionExpired = computed(() => route.query.session === 'expired');

async function submit(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    await auth.login(username.value, password.value);
    await router.push(String(route.query.redirect ?? '/'));
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Connexion impossible';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-institution" aria-labelledby="institution-title">
      <div class="login-brand">
        <img src="/ensp-logo.png" alt="Logo de l’ENSP Maroua" width="64" height="64" />
        <span>ENSP Maroua</span>
      </div>
      <div class="institution-copy">
        <h1 id="institution-title">Registre officiel des diplômes</h1>
        <p>École Nationale Supérieure Polytechnique de Maroua</p>
      </div>
      <div class="institution-note">
        <AppIcon name="shield" :size="20" />
        <span>
          Les opérations sensibles sont signées, journalisées et réservées aux comptes autorisés.
        </span>
      </div>
    </section>

    <section class="login-panel" aria-labelledby="login-title">
      <form id="login-form" class="login-form" @submit.prevent="submit">
        <div class="login-form__heading">
          <span class="login-kicker">Accès sécurisé</span>
          <h1 id="login-title">Administration des diplômes</h1>
          <p>Accédez au registre sécurisé de l’ENSP Maroua.</p>
        </div>

        <p v-if="sessionExpired" class="notice" role="status">
          <AppIcon name="alert" :size="18" />
          <span>Votre session a expiré. Veuillez vous reconnecter.</span>
        </p>

        <label class="field" for="login-username">
          <span>Nom d’utilisateur</span>
          <input
            id="login-username"
            v-model="username"
            name="username"
            autocomplete="username"
            autocapitalize="none"
            spellcheck="false"
            required
          />
        </label>

        <div class="field">
          <label for="login-password">Mot de passe</label>
          <span class="password-field">
            <input
              id="login-password"
              v-model="password"
              name="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              required
            />
            <button
              type="button"
              class="password-toggle"
              :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
              <AppIcon name="eye" :size="18" />
            </button>
          </span>
        </div>

        <p v-if="error" class="error" role="alert">
          <AppIcon name="alert" :size="18" />
          <span>{{ error }}</span>
        </p>

        <BaseButton type="submit" :disabled="loading">
          <AppIcon name="lock" :size="17" />
          {{ loading ? 'Connexion…' : 'Se connecter' }}
        </BaseButton>
        <p class="login-note">L’accès est réservé aux comptes autorisés.</p>
      </form>
    </section>
  </main>
</template>

<style scoped>
.login-page {
  background: var(--color-surface);
  display: grid;
  grid-template-columns: minmax(20rem, 0.9fr) minmax(26rem, 1.1fr);
  min-block-size: 100dvh;
}

.login-institution {
  background:
    linear-gradient(135deg, rgb(255 255 255 / 4%) 25%, transparent 25%) 0 0 / 32px 32px,
    var(--color-primary);
  color: #fff;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  padding: clamp(2rem, 5vw, 4rem);
}

.login-brand {
  align-items: center;
  display: flex;
  gap: 1rem;
  font-family: 'Libre Franklin', ui-sans-serif, sans-serif;
  font-weight: 600;
}

.login-brand img {
  background: #fff;
  border-radius: var(--radius-sm);
  block-size: 64px;
  object-fit: contain;
  padding: 3px;
  inline-size: 64px;
}

.institution-copy {
  max-inline-size: 34rem;
}

.institution-copy > p:first-child {
  color: var(--color-accent);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.institution-copy h1 {
  font-size: clamp(2rem, 4vw, 3.25rem);
  letter-spacing: -0.035em;
  line-height: 1.08;
  margin-block: 0.75rem;
}

.institution-copy > p:last-child {
  color: var(--color-nav-muted);
  font-size: 1rem;
  max-inline-size: 28rem;
}

.institution-note {
  align-items: flex-start;
  border-block-start: 1px solid rgb(255 255 255 / 15%);
  color: var(--color-nav-muted);
  display: flex;
  font-size: 0.8125rem;
  gap: 0.75rem;
  max-inline-size: 30rem;
  padding-block-start: 1rem;
}

.institution-note svg {
  color: var(--color-accent);
}

.login-panel {
  align-items: center;
  display: flex;
  justify-content: center;
  padding: clamp(1.5rem, 5vw, 4rem);
}

.login-form {
  display: grid;
  gap: 1.15rem;
  max-inline-size: 28rem;
  inline-size: 100%;
}

.login-form__heading {
  margin-block-end: 0.5rem;
}

.login-kicker {
  color: var(--color-secondary);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.login-form h1 {
  font-size: clamp(1.75rem, 3vw, 2.25rem);
  letter-spacing: -0.025em;
  margin-block: 0.5rem;
}

.login-form__heading p {
  color: var(--color-muted);
  margin: 0;
}

.field > label {
  color: var(--color-text);
}

.password-field {
  display: block;
  position: relative;
}

.password-field input {
  padding-inline-end: 3rem;
}

.password-toggle {
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: var(--radius-sm);
  color: var(--color-muted);
  display: inline-flex;
  inset-block-start: 50%;
  inset-inline-end: 0.25rem;
  justify-content: center;
  min-block-size: 38px;
  min-inline-size: 38px;
  padding: 0;
  position: absolute;
  transform: translateY(-50%);
}

.password-toggle:hover {
  background: var(--color-surface-secondary);
  color: var(--color-primary);
}

.login-note {
  color: var(--color-muted);
  font-size: 0.75rem;
  margin: 0;
  text-align: center;
}

@media (max-width: 860px) {
  .login-page {
    grid-template-columns: 1fr;
  }

  .login-institution {
    gap: 3rem;
    min-block-size: 20rem;
  }

  .institution-copy h1 {
    font-size: clamp(1.8rem, 8vw, 2.5rem);
  }

  .institution-note {
    display: none;
  }
}
</style>
