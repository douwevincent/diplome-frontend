<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { PageResponse, User } from '@diplome/api-client';
import { AppIcon, BaseButton, formatDate, type AppIconName } from '@diplome/ui';
import ConfirmActionDialog from '../components/ConfirmActionDialog.vue';
import TemporaryPasswordDialog from '../components/TemporaryPasswordDialog.vue';
import UserFormDialog, {
  type UserFormSubmission,
} from '../components/UserFormDialog.vue';
import { api } from '../services/api';

type UserActionKind = 'lock' | 'unlock' | 'reset' | 'delete';

interface UserAction {
  kind: UserActionKind;
  user: User;
}

const page = ref<PageResponse<User> | null>(null);
const includeDeleted = ref(false);
const query = ref('');
const error = ref('');
const message = ref('');

const userFormMode = ref<'create' | 'edit' | null>(null);
const selectedUser = ref<User | null>(null);
const formLoading = ref(false);
const formError = ref('');

const pendingAction = ref<UserAction | null>(null);
const actionLoading = ref(false);
const actionError = ref('');
const temporaryPassword = ref<{ username: string; password: string } | null>(null);

const actionTitle = computed(() => {
  if (!pendingAction.value) return '';
  const { kind, user } = pendingAction.value;
  if (kind === 'lock') return `Verrouiller le compte de ${user.username}`;
  if (kind === 'unlock') return `Déverrouiller le compte de ${user.username}`;
  if (kind === 'reset') return `Réinitialiser le mot de passe de ${user.username}`;
  return `Supprimer le compte de ${user.username}`;
});

const actionDescription = computed(() => {
  if (!pendingAction.value) return '';
  const { kind, user } = pendingAction.value;
  if (kind === 'lock') {
    return 'L’utilisateur ne pourra plus se connecter jusqu’au déverrouillage du compte.';
  }
  if (kind === 'unlock') {
    return 'L’utilisateur pourra de nouveau se connecter avec ses identifiants actuels.';
  }
  if (kind === 'reset') {
    return 'Un nouveau mot de passe temporaire sera généré et affiché une seule fois.';
  }
  return `Cette action archive le compte ${user.email} et conserve le motif dans le journal d’audit.`;
});

const actionConfirmLabel = computed(() => {
  if (!pendingAction.value) return 'Confirmer';
  if (pendingAction.value.kind === 'lock') return 'Verrouiller';
  if (pendingAction.value.kind === 'unlock') return 'Déverrouiller';
  if (pendingAction.value.kind === 'reset') return 'Réinitialiser';
  return 'Supprimer le compte';
});

const actionConfirmIcon = computed<AppIconName>(() => {
  if (!pendingAction.value) return 'check';
  if (pendingAction.value.kind === 'lock') return 'lock';
  if (pendingAction.value.kind === 'unlock') return 'key';
  if (pendingAction.value.kind === 'reset') return 'refresh';
  return 'trash';
});

const actionRequiresReason = computed(() => pendingAction.value?.kind === 'delete');
const actionIsDanger = computed(
  () => pendingAction.value?.kind === 'delete' || pendingAction.value?.kind === 'lock',
);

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

function openCreate(): void {
  selectedUser.value = null;
  formError.value = '';
  userFormMode.value = 'create';
}

function openEdit(user: User): void {
  selectedUser.value = user;
  formError.value = '';
  userFormMode.value = 'edit';
}

function closeUserForm(): void {
  if (formLoading.value) return;
  userFormMode.value = null;
  selectedUser.value = null;
  formError.value = '';
}

async function saveUser(payload: UserFormSubmission): Promise<void> {
  formLoading.value = true;
  formError.value = '';
  try {
    if (userFormMode.value === 'create') {
      await api.createUser(payload);
      message.value = 'Utilisateur créé.';
    } else if (selectedUser.value) {
      if (payload.email !== selectedUser.value.email) {
        await api.updateUserEmail(selectedUser.value.id, payload.email);
      }
      if (payload.role !== selectedUser.value.role) {
        await api.changeUserRole(selectedUser.value.id, payload.role);
      }
      message.value = 'Utilisateur modifié.';
    }
    userFormMode.value = null;
    selectedUser.value = null;
    await load();
  } catch (caught) {
    formError.value = caught instanceof Error ? caught.message : 'Enregistrement impossible';
  } finally {
    formLoading.value = false;
  }
}

function askAction(kind: UserActionKind, user: User): void {
  pendingAction.value = { kind, user };
  actionError.value = '';
}

function closeAction(): void {
  if (actionLoading.value) return;
  pendingAction.value = null;
  actionError.value = '';
}

async function confirmAction(reason: string): Promise<void> {
  if (!pendingAction.value) return;
  const { kind, user } = pendingAction.value;
  actionLoading.value = true;
  actionError.value = '';
  message.value = '';

  try {
    if (kind === 'lock') {
      await api.lockUser(user.id);
      message.value = 'Compte verrouillé.';
    } else if (kind === 'unlock') {
      await api.unlockUser(user.id);
      message.value = 'Compte déverrouillé.';
    } else if (kind === 'delete') {
      await api.deleteUser(user.id, reason);
      message.value = 'Utilisateur supprimé.';
    } else {
      const result = await api.resetUserPassword(user.id);
      temporaryPassword.value = {
        username: user.username,
        password: result.temporaryPassword,
      };
      message.value = 'Mot de passe réinitialisé.';
    }

    pendingAction.value = null;
    await load();
  } catch (caught) {
    actionError.value = caught instanceof Error ? caught.message : 'Opération impossible';
  } finally {
    actionLoading.value = false;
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
      <BaseButton @click="openCreate">
        <AppIcon name="plus" :size="17" />
        Créer un utilisateur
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

    <div class="users-layout">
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
                  <span class="role-label">{{ user.role }}</span>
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
                      class="row-action row-action--icon"
                      aria-label="Modifier"
                      title="Modifier"
                      @click="openEdit(user)"
                    >
                      <AppIcon name="edit" :size="14" />
                    </button>
                    <button
                      v-if="!user.deleted"
                      type="button"
                      class="row-action row-action--icon"
                      :aria-label="user.locked ? 'Déverrouiller' : 'Verrouiller'"
                      :title="user.locked ? 'Déverrouiller' : 'Verrouiller'"
                      @click="askAction(user.locked ? 'unlock' : 'lock', user)"
                    >
                      <AppIcon :name="user.locked ? 'key' : 'lock'" :size="14" />
                    </button>
                    <button
                      v-if="!user.deleted"
                      type="button"
                      class="row-action row-action--icon"
                      aria-label="Réinitialiser"
                      title="Réinitialiser"
                      @click="askAction('reset', user)"
                    >
                      <AppIcon name="refresh" :size="14" />
                    </button>
                    <button
                      v-if="!user.deleted"
                      type="button"
                      class="row-action row-action--danger row-action--icon"
                      aria-label="Supprimer"
                      title="Supprimer"
                      @click="askAction('delete', user)"
                    >
                      <AppIcon name="trash" :size="14" />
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
    </div>

    <UserFormDialog
      v-if="userFormMode"
      :mode="userFormMode"
      :user="selectedUser"
      :loading="formLoading"
      :error="formError"
      @close="closeUserForm"
      @submit="saveUser"
    />

    <ConfirmActionDialog
      v-if="pendingAction"
      :title="actionTitle"
      :description="actionDescription"
      :confirm-label="actionConfirmLabel"
      :confirm-icon="actionConfirmIcon"
      :confirm-variant="actionIsDanger ? 'danger' : 'primary'"
      :show-reason="actionRequiresReason"
      :reason-required="actionRequiresReason"
      reason-label="Motif de suppression"
      reason-placeholder="ex. Départ de l’agent ou retrait du compte"
      :note="
        actionRequiresReason
          ? 'Cette opération est journalisée. Un motif administratif est obligatoire.'
          : ''
      "
      :error="actionError"
      :loading="actionLoading"
      @close="closeAction"
      @confirm="confirmAction"
    />

    <TemporaryPasswordDialog
      v-if="temporaryPassword"
      :username="temporaryPassword.username"
      :password="temporaryPassword.password"
      @close="temporaryPassword = null"
    />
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

.users-panel {
  overflow: hidden;
  padding: 0;
}

.users-panel .table-region {
  border: 0;
  border-radius: var(--radius-lg);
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
  flex-wrap: nowrap;
  justify-content: flex-start;
}

.role-label {
  color: var(--color-secondary);
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 0.75rem;
  font-weight: 600;
}
</style>
