<script setup lang="ts">
import { ref, useId } from 'vue';
import {
  AppIcon,
  BaseButton,
  BaseDialog,
  type AppIconName,
} from '@diplome/ui';

const props = withDefaults(
  defineProps<{
    title: string;
    description: string;
    eyebrow?: string;
    confirmLabel?: string;
    confirmIcon?: AppIconName;
    confirmVariant?: 'primary' | 'danger';
    showReason?: boolean;
    reasonRequired?: boolean;
    reasonLabel?: string;
    reasonPlaceholder?: string;
    defaultReason?: string;
    note?: string;
    error?: string;
    loading?: boolean;
  }>(),
  {
    eyebrow: 'Confirmation requise',
    confirmLabel: 'Confirmer',
    confirmIcon: 'check',
    confirmVariant: 'primary',
    showReason: true,
    reasonRequired: true,
    reasonLabel: 'Motif',
    reasonPlaceholder: '',
    defaultReason: '',
    note: '',
    error: '',
    loading: false,
  },
);

const emit = defineEmits<{
  close: [];
  confirm: [reason: string];
}>();

const instanceId = useId();
const reasonId = `confirmation-reason-${instanceId}`;
const reason = ref(props.defaultReason);
const localError = ref('');
const reasonInput = ref<HTMLInputElement | null>(null);

function confirm(): void {
  if (props.loading) return;

  const value = reason.value.trim();
  if (props.showReason && props.reasonRequired && !value) {
    localError.value = 'Saisissez un motif pour continuer.';
    reasonInput.value?.focus();
    return;
  }

  localError.value = '';
  emit('confirm', props.showReason ? value : '');
}
</script>

<template>
  <BaseDialog
    :title="title"
    :description="description"
    :eyebrow="eyebrow"
    :busy="loading"
    size="small"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="confirm">
      <p v-if="note" class="dialog-note">{{ note }}</p>

      <label v-if="showReason" class="field" :for="reasonId">
        <span>{{ reasonLabel }}</span>
        <input
          :id="reasonId"
          ref="reasonInput"
          v-model="reason"
          type="text"
          maxlength="255"
          autocomplete="off"
          :placeholder="reasonPlaceholder"
          :aria-invalid="Boolean(localError || error)"
          autofocus
        />
        <span v-if="reasonRequired" class="field-hint">
          Ce motif sera conservé dans le journal d’audit.
        </span>
      </label>

      <p v-if="localError" class="error" role="alert">{{ localError }}</p>
      <p v-else-if="error" class="error" role="alert">{{ error }}</p>

      <div class="dialog-actions">
        <BaseButton
          variant="secondary"
          :disabled="loading"
          :autofocus="!showReason"
          @click="emit('close')"
        >
          Annuler
        </BaseButton>
        <BaseButton type="submit" :variant="confirmVariant" :disabled="loading">
          <AppIcon :name="confirmIcon" :size="17" />
          {{ loading ? 'Traitement…' : confirmLabel }}
        </BaseButton>
      </div>
    </form>
  </BaseDialog>
</template>
