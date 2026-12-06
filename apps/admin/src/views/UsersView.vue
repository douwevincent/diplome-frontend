<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import type { PageResponse, User, UserRole } from '@diplome/api-client';
import { AppIcon, BaseButton, formatDate } from '@diplome/ui';
import { api } from '../services/api';

const page = ref<PageResponse<User> | null>(null);
const includeDeleted = ref(false);
const query = ref('');
const error = ref('');
const message = ref('');
const showForm = ref(true);
const form = reactive({
  username: '',
  email: '',
  password: '',
  role: 'ISSUER' as UserRole,
});

async function load(): Promise<void> {
  error.value = '';
  try {
    page.value = await api.listUsers({
      q: query.value,
      includeDeleted: includeDeleted.value,
      size: 50,
      sort: 'username,asc',
    });
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Chargement impossible';
  }
}

async function createUser(): Promise<void> {
  error.value = '';
  try {
    await api.createUser(form);
    Object.assign(form, {
      username: '',
      email: '',
      password: '',
      role: 'ISSUER',
    });
    message.value = 'Utilisateur créé.';
    await load();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Création impossible';
  }
}

async function changeRole(user: User, event: Event): Promise<void> {
  const role = (event.target as HTMLSelectElement).value as UserRole;
  await perform(() => api.changeUserRole(user.id, role), 'Rôle modifié.');
}

async function toggleLock(user: User): Promise<void> {
  await perform(
    () => (user.locked ? api.unlockUser(user.id) : api.lockUser(user.id)),
    user.locked ? 'Compte déverrouillé.' : 'Compte verrouillé.',
  );
}

async function resetPassword(user: User): Promise<void> {
  await perform(async () => {
    const result = await api.resetUserPassword(user.id);
    alert(`Mot de passe temporaire de ${user.username} :\n\n${result.temporaryPassword}`);
  }, 'Mot de passe réinitialisé.');
}

async function removeUser(user: User): Promise<void> {
  const reason = prompt(`Motif de suppression de ${user.username} ?`, 'Retrait du compte');
  if (reason === null) return;
  await perform(() => api.deleteUser(user.id, reason), 'Utilisateur supprimé.');
}

async function perform(action: () => Promise<unknown>, success: string): Promise<void> {
  error.value = '';
  message.value = '';
  try {
    await action();
    message.value = success;
    await load();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Opération impossible';
  }
}

onMounted(load);
</script>

<template>
  <section class="users-page">
    <div class="page-header">
      <div>
        <h1>Utilisateurs</h1>
        <p>Comptes administrateurs, émetteurs et vérificateurs.</p>
      </div>
      <BaseButton @click="showForm = !showForm">
        <AppIcon :name="showForm ? 'close' : 'plus'" :size="17" />
        {{ showForm ? 'Fermer le formulaire' : 'Créer un utilisateur' }}
      </BaseButton>
    </div>

    <p v-if="error" class="error" role="alert">
      <AppIcon name="alert" :size="18" />
      <span>{{ error }}</span>
    </p>
    <p v-if="message" class="success" role="status">
      <AppIcon name="check" :size="18" />
      <span>{{ message }}</span>
    </p>

    <search aria-label="Rechercher un utilisateur">
      <form class="panel search-panel search-panel--compact" @submit.prevent="load">
        <label class="field" for="user-query">
          <span>Rechercher un utilisateur</span>
          <input
            id="user-query"
            v-model="query"
            name="q"
            type="search"
            placeholder="Nom d’utilisateur ou email"
            autocomplete="off"
            spellcheck="false"
          />
        </label>
        <label class="checkbox-field" for="include-deleted-users">
          <input
            id="include-deleted-users"
            v-model="includeDeleted"
            name="includeDeleted"
            type="checkbox"
          />
          <span>Inclure les supprimés</span>
        </label>
        <BaseButton type="submit">
          <AppIcon name="search" :size="17" />
          Rechercher
        </BaseButton>
      </form>
    </search>

    <div class="users-layout" :class="{ 'has-form': showForm }">
      <div class="panel users-panel">
        <div class="table-region" role="region" aria-labelledby="users-table-title" tabindex="0">
          <table class="data-table">
            <caption id="users-table-title">Comptes utilisateurs du registre</caption>
            <thead>
              <tr>
                <th scope="col">Utilisateur</th>
                <th scope="col">Rôle</th>
                <th scope="col">État</th>
                <th scope="col">Suppression</th>
                <th scope="col"><span class="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in page?.content ?? []" :key="user.id">
                <th scope="row" data-label="Utilisateur">
                  <strong>{{ user.username }}</strong>
                  <small>{{ user.email }}</small>
                </th>
                <td data-label="Rôle">
                  <select
                    :value="user.role"
                    :disabled="user.deleted"
                    :aria-label="`Rôle pour ${user.username}`"
                    @change="changeRole(user, $event)"
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="ISSUER">ISSUER</option>
                    <option value="VERIFIER">VERIFIER</option>
                    <option value="USER">USER</option>
                  </select>
                </td>
                <td data-label="État">
                  <span :class="['account-state', user.locked ? 'is-locked' : 'is-active']">
                    {{ user.locked ? 'Verrouillé' : 'Actif' }}
                  </span>
                </td>
                <td data-label="Suppression">
                  <span v-if="user.deleted" class="account-state is-deleted">Supprimé</span>
                  <span v-else class="muted">—</span>
                  <small v-if="user.deletedAt">{{ formatDate(user.deletedAt) }}</small>
                </td>
                <td data-label="Actions">
                  <div class="row-actions user-actions">
                    <button
                      v-if="!user.deleted"
                      type="button"
                      class="row-action"
                      @click="toggleLock(user)"
                    >
                      {{ user.locked ? 'Déverrouiller' : 'Verrouiller' }}
                    </button>
                    <button
                      v-if="!user.deleted"
                      type="button"
                      class="row-action"
                      @click="resetPassword(user)"
                    >
                      Réinitialiser
                    </button>
                    <button
                      v-if="!user.deleted"
                      type="button"
                      class="row-action row-action--danger"
                      @click="removeUser(user)"
                    >
                      Supprimer
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="!page?.content.length">
                <td colspan="5" class="empty">Aucun utilisateur trouvé.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <aside v-if="showForm" class="panel create-user-card" aria-labelledby="new-user-title">
        <div class="panel-heading">
          <h2 id="new-user-title">Nouveau compte</h2>
        </div>
        <form id="create-user-form" class="stack" @submit.prevent="createUser">
          <label class="field" for="new-username">
            <span>Nom d’utilisateur</span>
            <input
              id="new-username"
              v-model="form.username"
              name="username"
              autocomplete="off"
              autocapitalize="none"
              spellcheck="false"
              required
            />
          </label>
          <label class="field" for="new-email">
            <span>Email</span>
            <input
              id="new-email"
              v-model="form.email"
              name="email"
              type="email"
              autocomplete="email"
              required
            />
          </label>
          <label class="field" for="new-password">
            <span>Mot de passe initial</span>
            <input
              id="new-password"
              v-model="form.password"
              name="password"
              type="password"
              autocomplete="new-password"
              minlength="12"
              required
            />
          </label>
          <label class="field" for="new-role">
            <span>Rôle</span>
            <select id="new-role" v-model="form.role" name="role">
              <option value="ADMIN">Administrateur</option>
              <option value="ISSUER">Émetteur</option>
              <option value="VERIFIER">Vérificateur</option>
              <option value="USER">Utilisateur</option>
            </select>
          </label>
          <BaseButton type="submit">
            <AppIcon name="plus" :size="17" />
            Créer
          </BaseButton>
        </form>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.users-page {
  display: grid;
  gap: 1.5rem;
}

.users-layout {
  align-items: start;
  display: grid;
  gap: 1.5rem;
  grid-template-columns: minmax(0, 1fr);
}

.users-layout.has-form {
  grid-template-columns: minmax(0, 2.3fr) minmax(18rem, 1fr);
}

.users-panel {
  overflow: hidden;
  padding: 0;
}

.users-panel .table-region {
  border: 0;
  border-radius: var(--radius-lg);
}

.data-table select {
  min-inline-size: 7.5rem;
  min-block-size: 36px;
  padding-block: 0.25rem;
}

.account-state {
  font-size: 0.75rem;
  font-weight: 600;
}

.account-state.is-active {
  color: var(--color-success);
}

.account-state.is-locked,
.account-state.is-deleted {
  color: var(--color-error);
}

.user-actions {
  justify-content: flex-start;
}

.create-user-card {
  position: sticky;
  inset-block-start: 1.5rem;
}

.create-user-card .panel-heading h2 {
  font-size: 1.125rem;
}

@media (max-width: 1100px) {
  .users-layout.has-form {
    grid-template-columns: 1fr;
  }

  .create-user-card {
    position: static;
  }
}
</style>
