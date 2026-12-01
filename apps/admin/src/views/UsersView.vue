<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import type { PageResponse, User, UserRole } from '@diplome/api-client';
import { BaseButton, formatDate } from '@diplome/ui';
import { api } from '../services/api';

const page = ref<PageResponse<User> | null>(null);
const includeDeleted = ref(false);
const query = ref('');
const error = ref('');
const message = ref('');
const showForm = ref(false);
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
    showForm.value = false;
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
  <section>
    <div class="page-header">
      <div>
        <h1>Utilisateurs</h1>
        <p class="muted">Comptes administrateurs, émetteurs et vérificateurs.</p>
      </div>
      <BaseButton @click="showForm = !showForm">
        {{ showForm ? 'Fermer' : 'Créer un utilisateur' }}
      </BaseButton>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="message" class="success">{{ message }}</p>

    <form v-if="showForm" class="panel form-grid" @submit.prevent="createUser">
      <label>
        Nom d’utilisateur
        <input v-model="form.username" required />
      </label>
      <label>
        Email
        <input v-model="form.email" type="email" required />
      </label>
      <label>
        Mot de passe initial
        <input v-model="form.password" type="password" minlength="12" required />
      </label>
      <label>
        Rôle
        <select v-model="form.role">
          <option value="ADMIN">Administrateur</option>
          <option value="ISSUER">Émetteur</option>
          <option value="VERIFIER">Vérificateur</option>
          <option value="USER">Utilisateur</option>
        </select>
      </label>
      <div class="actions form-grid__full">
        <BaseButton type="submit">Créer</BaseButton>
      </div>
    </form>

    <div class="panel">
      <form class="toolbar" @submit.prevent="load">
        <input v-model="query" placeholder="Nom d’utilisateur ou email" />
        <label class="checkbox">
          <input v-model="includeDeleted" type="checkbox" @change="load" />
          Inclure les supprimés
        </label>
        <BaseButton type="submit" variant="secondary">Rechercher</BaseButton>
      </form>

      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Utilisateur</th><th>Rôle</th><th>État</th><th>Suppression</th><th /></tr>
          </thead>
          <tbody>
            <tr v-for="user in page?.content ?? []" :key="user.id">
              <td><strong>{{ user.username }}</strong><small>{{ user.email }}</small></td>
              <td>
                <select
                  :value="user.role"
                  :disabled="user.deleted"
                  @change="changeRole(user, $event)"
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="ISSUER">ISSUER</option>
                  <option value="VERIFIER">VERIFIER</option>
                  <option value="USER">USER</option>
                </select>
              </td>
              <td>
                <span :class="user.locked ? 'bad' : 'good'">
                  {{ user.locked ? 'Verrouillé' : 'Actif' }}
                </span>
              </td>
              <td>
                <span v-if="user.deleted" class="bad">Supprimé</span>
                <span v-else class="muted">—</span>
                <small v-if="user.deletedAt">{{ formatDate(user.deletedAt) }}</small>
              </td>
              <td class="row-actions">
                <button v-if="!user.deleted" @click="toggleLock(user)">
                  {{ user.locked ? 'Déverrouiller' : 'Verrouiller' }}
                </button>
                <button v-if="!user.deleted" @click="resetPassword(user)">Réinitialiser</button>
                <button v-if="!user.deleted" class="danger" @click="removeUser(user)">Supprimer</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

<style scoped>
.checkbox {
  align-items: center;
  display: flex;
  font-size: 0.85rem;
  gap: 0.4rem;
}

.table-wrap {
  overflow-x: auto;
}

td small {
  color: #728093;
  display: block;
  margin-top: 0.2rem;
}

.good {
  color: #17643a;
  font-weight: 700;
}

.bad,
.danger {
  color: #a32832;
  font-weight: 700;
}

.row-actions {
  white-space: nowrap;
}

.row-actions button {
  background: none;
  border: 0;
  cursor: pointer;
  margin-left: 0.55rem;
}
</style>
