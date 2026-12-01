<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { BaseButton } from '@diplome/ui';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();
const username = ref('');
const password = ref('');
const loading = ref(false);
const error = ref('');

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
  <section class="login-card">
    <div class="login-card__header">
      <span class="login-mark">ENSP</span>
      <p>République du Cameroun</p>
      <h1>Administration des diplômes</h1>
      <small>École Nationale Supérieure Polytechnique de Maroua</small>
    </div>

    <form @submit.prevent="submit">
      <label>
        Nom d’utilisateur
        <input v-model="username" autocomplete="username" required />
      </label>
      <label>
        Mot de passe
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <BaseButton type="submit" :disabled="loading">
        {{ loading ? 'Connexion…' : 'Se connecter' }}
      </BaseButton>
    </form>
  </section>
</template>

<style scoped>
.login-card {
  background: white;
  border-radius: 1.4rem;
  box-shadow: 0 24px 80px rgba(3, 19, 37, 0.35);
  max-width: 440px;
  overflow: hidden;
  width: 100%;
}

.login-card__header {
  background: #f6f8fb;
  border-bottom: 5px solid #f2b544;
  padding: 2rem;
  text-align: center;
}

.login-card__header p {
  color: #697789;
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  margin-bottom: 0.7rem;
  text-transform: uppercase;
}

.login-card__header h1 {
  color: #173f6b;
  font-size: 1.55rem;
  margin: 0.4rem 0;
}

.login-mark {
  align-items: center;
  background: #173f6b;
  border-radius: 0.75rem;
  color: white;
  display: inline-flex;
  font-weight: 900;
  height: 52px;
  justify-content: center;
  width: 52px;
}

form {
  display: grid;
  gap: 1rem;
  padding: 2rem;
}

label {
  display: grid;
  font-size: 0.85rem;
  font-weight: 700;
  gap: 0.4rem;
}
</style>
