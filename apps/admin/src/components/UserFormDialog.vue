<script setup lang="ts">
import { computed, reactive } from 'vue';
import type { User, UserRole } from '@diplome/api-client';
import { AppIcon, BaseButton, BaseDialog } from '@diplome/ui';

export interface UserFormSubmission {
  username: string;
  email: string;
  password: string;
  role: UserRole;
}

const props = defineProps<{
  mode: 'create' | 'edit';
  user?: User | null;
  loading: boolean;
  error: string;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: UserFormSubmission];
}>();

const form = reactive<UserFormSubmission>({
  username: props.user?.username ?? '',
  email: props.user?.email ?? '',
  password: '',
  role: props.user?.role ?? 'ISSUER',
});

const title = computed(() =>
  props.mode === 'create' ? 'Créer un utilisateur' : `Modifier ${props.user?.username ?? 'le compte'}`,
);
const description = computed(() =>
  props.mode === 'create'
    ? 'Créez un compte et attribuez immédiatement son rôle.'
    : 'Mettez à jour l’adresse email ou le rôle de ce compte.',
);

function submit(): void {
  emit('submit', { ...form });
}
</script>

<template>
  <BaseDialog
    :title="title"
    :description="description"
    eyebrow="Compte utilisateur"
    :busy="loading"
    size="small"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="submit">
      <label class="field" for="user-account-name">
        <span>Nom d’utilisateur</span>
        <input
          id="user-account-name"
          v-model="form.username"
          name="username"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          :readonly="mode === 'edit'"
          :autofocus="mode === 'create'"
          required
        />
        <span v-if="mode === 'edit'" class="field-hint">
          Le nom d’utilisateur ne peut pas être modifié.
        </span>
      </label>

      <label class="field" for="user-account-email">
        <span>Email</span>
        <input
          id="user-account-email"
          v-model="form.email"
          name="email"
          type="email"
          autocomplete="email"
          :autofocus="mode === 'edit'"
          required
        />
      </label>

      <label v-if="mode === 'create'" class="field" for="user-account-password">
        <span>Mot de passe initial</span>
        <input
          id="user-account-password"
          v-model="form.password"
          name="password"
          type="password"
          autocomplete="new-password"
          minlength="12"
          required
        />
        <span class="field-hint">12 caractères minimum.</span>
      </label>

      <label class="field" for="user-account-role">
        <span>Rôle</span>
        <select id="user-account-role" v-model="form.role" name="role">
          <option value="ADMIN">Administrateur</option>
          <option value="ISSUER">Émetteur</option>
          <option value="VERIFIER">Vérificateur</option>
          <option value="USER">Utilisateur</option>
        </select>
      </label>

      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <div class="dialog-actions">
        <BaseButton variant="secondary" :disabled="loading" @click="emit('close')">
          Annuler
        </BaseButton>
        <BaseButton type="submit" :disabled="loading">
          <AppIcon :name="mode === 'create' ? 'plus' : 'check'" :size="17" />
          {{
            loading
              ? 'Enregistrement…'
              : mode === 'create'
                ? 'Créer le compte'
                : 'Enregistrer'
          }}
        </BaseButton>
      </div>
    </form>
  </BaseDialog>
</template>
