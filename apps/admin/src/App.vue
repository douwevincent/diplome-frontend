<script setup lang="ts">
import { RouterView, useRoute, useRouter } from 'vue-router';
import { useAuthStore } from './stores/auth';
import { computed } from 'vue';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const isPublic = computed(() => Boolean(route.meta.public));

function logout(): void {
  auth.logout();
  router.push('/login');
}
</script>

<template>
  <div v-if="isPublic" class="public-shell">
    <RouterView />
  </div>
  <div v-else class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <span class="brand__mark">ENSP</span>
        <div>
          <strong>Diplômes</strong>
          <small>Administration</small>
        </div>
      </div>
      <nav>
        <RouterLink to="/">Tableau de bord</RouterLink>
        <RouterLink to="/diplomes">Diplômes</RouterLink>
        <RouterLink to="/diplomes/nouveau">Nouveau diplôme</RouterLink>
        <RouterLink to="/utilisateurs">Utilisateurs</RouterLink>
        <RouterLink to="/referentiels">Référentiels</RouterLink>
        <RouterLink to="/registre">Registre et clés</RouterLink>
      </nav>
      <button class="logout" @click="logout">Déconnexion</button>
    </aside>
    <main>
      <header class="topbar">
        <div>
          <small>Session administrateur</small>
          <strong>{{ auth.username }}</strong>
        </div>
      </header>
      <RouterView />
    </main>
  </div>
</template>
