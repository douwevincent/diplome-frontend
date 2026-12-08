<script setup lang="ts">
import { ref, useId } from 'vue';
import { AppIcon, BaseButton, BaseDialog } from '@diplome/ui';

const props = defineProps<{
  username: string;
  password: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

const passwordId = `temporary-password-${useId()}`;
const copyError = ref('');
const copied = ref(false);

async function copyPassword(): Promise<void> {
  copyError.value = '';
  try {
    await navigator.clipboard.writeText(props.password);
    copied.value = true;
  } catch {
    copyError.value = 'Copie automatique impossible. Sélectionnez le mot de passe manuellement.';
  }
}
</script>

<template>
  <BaseDialog
    :title="`Mot de passe réinitialisé pour ${username}`"
    description="Transmettez ce mot de passe temporaire par un canal sécurisé. Il ne sera plus affiché ensuite."
    eyebrow="Opération réussie"
    size="small"
    @close="emit('close')"
  >
    <div class="dialog-form">
      <label class="field" :for="passwordId">
        <span>Mot de passe temporaire</span>
        <input :id="passwordId" class="mono temporary-password" :value="password" readonly autofocus />
      </label>
      <p v-if="copyError" class="error" role="alert">{{ copyError }}</p>
      <p v-else-if="copied" class="success" role="status">
        <AppIcon name="check" :size="17" />
        <span>Mot de passe copié.</span>
      </p>
      <div class="dialog-actions">
        <BaseButton variant="secondary" @click="copyPassword">
          <AppIcon name="copy" :size="17" />
          Copier
        </BaseButton>
        <BaseButton @click="emit('close')">Terminer</BaseButton>
      </div>
    </div>
  </BaseDialog>
</template>

<style scoped>
.temporary-password {
  color: var(--color-primary);
  font-size: 0.9rem;
  font-weight: 600;
}
</style>
