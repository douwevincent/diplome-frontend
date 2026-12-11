<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterView, useRoute, useRouter } from 'vue-router';
import { AppIcon, type AppIconName } from '@diplome/ui';
import { useAuthStore } from './stores/auth';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();
const menuOpen = ref(false);
const menuButton = ref<HTMLButtonElement | null>(null);
const closeButton = ref<HTMLButtonElement | null>(null);

const navigation: Array<{ label: string; to: string; icon: AppIconName }> = [
  { label: 'Tableau de bord', to: '/', icon: 'dashboard' },
  { label: 'Référentiels', to: '/referentiels', icon: 'book' },
  { label: 'Étudiants', to: '/etudiants', icon: 'students' },
  { label: 'Diplômes', to: '/diplomes', icon: 'diplomas' },
  { label: 'Utilisateurs', to: '/utilisateurs', icon: 'users' },
  { label: 'Registre et clés', to: '/registre', icon: 'key' },
];

const isPublic = computed(() => Boolean(route.meta.public));
const breadcrumbItems = computed(() => {
  if (route.path === '/') return ['Administration', 'Tableau de bord'];
  if (route.path === '/diplomes') return ['Administration', 'Diplômes'];
  if (route.path.startsWith('/diplomes/')) return ['Administration', 'Diplômes', 'Détail'];
  if (route.path === '/utilisateurs') return ['Administration', 'Utilisateurs'];
  if (route.path === '/etudiants') return ['Administration', 'Étudiants'];
  if (route.path.startsWith('/referentiels')) {
    const labels: Record<string, string> = {
      departements: 'Départements',
      specialites: 'Spécialités',
      'types-diplomes': 'Types de diplômes',
      parcours: 'Parcours',
    };
    const kind = String(route.params.kind ?? '');
    return ['Administration', 'Référentiels', labels[kind] ?? 'Départements'];
  }
  if (route.path === '/registre') return ['Administration', 'Registre et clés'];
  return ['Administration'];
});
const initials = computed(() => {
  const username = auth.username?.trim();
  if (!username) return 'AD';
  return username
    .split(/[.\s_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
});

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false;
  },
);

watch(menuOpen, async (open) => {
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) {
    await nextTick();
    closeButton.value?.focus();
  }
});

function toggleMenu(): void {
  menuOpen.value = !menuOpen.value;
}

function closeMenu(restoreFocus = true): void {
  if (!menuOpen.value) return;
  menuOpen.value = false;
  if (restoreFocus) menuButton.value?.focus();
}

function isNavigationActive(target: string): boolean {
  if (target === '/') return route.path === '/';
  return route.path === target || route.path.startsWith(`${target}/`);
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && menuOpen.value) closeMenu();
}

function logout(): void {
  auth.logout();
  router.push('/login');
}

onMounted(() => document.addEventListener('keydown', handleKeydown));
onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = '';
});
</script>

<template>
  <div v-if="isPublic" class="public-shell">
    <RouterView />
  </div>

  <div v-else class="admin-shell">
    <a class="skip-link" href="#main-content">Aller au contenu principal</a>

    <button
      v-if="menuOpen"
      type="button"
      class="sidebar-backdrop"
      aria-label="Fermer le menu de navigation"
      @click="closeMenu()"
    />

    <aside
      id="admin-sidebar"
      class="admin-sidebar"
      :class="{ 'is-open': menuOpen }"
      aria-label="Navigation principale"
    >
      <div class="sidebar-scroll">
        <div class="sidebar-brand">
          <img src="/ensp-logo.png" alt="Logo de l’ENSP Maroua" width="42" height="42" />
          <div>
            <strong>Diplômes</strong>
            <span>Administration</span>
          </div>
          <button
            ref="closeButton"
            type="button"
            class="sidebar-icon-button sidebar-close"
            aria-label="Fermer le menu"
            @click="closeMenu()"
          >
            <AppIcon name="close" :size="20" />
          </button>
        </div>

        <nav class="sidebar-nav" aria-label="Menu d’administration">
          <RouterLink
            v-for="item in navigation"
            :key="item.to"
            :to="item.to"
            class="sidebar-link"
            :class="{ 'is-active': isNavigationActive(item.to) }"
            :aria-current="isNavigationActive(item.to) ? 'page' : undefined"
          >
            <AppIcon :name="item.icon" :size="20" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </nav>
      </div>

      <div class="sidebar-footer">
        <div class="session-state">
          <AppIcon name="lock" :size="16" />
          <span>Session sécurisée</span>
        </div>
        <div class="sidebar-user">
          <strong>{{ auth.username ?? 'Administrateur' }}</strong>
          <span>Administrateur</span>
        </div>
        <button type="button" class="sidebar-logout" @click="logout">
          <AppIcon name="logout" :size="17" />
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>

    <div class="admin-main" :inert="menuOpen || undefined">
      <header class="admin-topbar">
        <div class="topbar-location">
          <button
            ref="menuButton"
            type="button"
            class="sidebar-icon-button mobile-menu-button"
            aria-label="Ouvrir le menu de navigation"
            :aria-expanded="menuOpen"
            aria-controls="admin-sidebar"
            @click="toggleMenu"
          >
            <AppIcon name="menu" :size="21" />
          </button>
          <nav aria-label="Fil d’Ariane" class="breadcrumbs">
            <template v-for="(item, index) in breadcrumbItems" :key="`${item}-${index}`">
              <span v-if="index > 0" aria-hidden="true">/</span>
              <strong v-if="index === breadcrumbItems.length - 1">{{ item }}</strong>
              <span v-else>{{ item }}</span>
            </template>
          </nav>
        </div>
        <div class="topbar-session">
          <span class="registry-online">
            <AppIcon name="check" :size="14" :stroke-width="2" />
            Registre opérationnel
          </span>
          <span class="topbar-note">Session sécurisée</span>
          <span class="user-avatar" :title="auth.username ?? 'Administrateur'">{{ initials }}</span>
        </div>
      </header>

      <main id="main-content" class="admin-content" tabindex="-1">
        <RouterView />
      </main>
    </div>
  </div>
</template>
