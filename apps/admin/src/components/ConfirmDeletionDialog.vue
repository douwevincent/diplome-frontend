<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { AppIcon, BaseButton } from '@diplome/ui';

const props = withDefaults(
  defineProps<{
    title: string;
    description: string;
    error?: string;
    loading?: boolean;
  }>(),
  {
    error: '',
    loading: false,
  },
);

const emit = defineEmits<{
  close: [];
  confirm: [reason: string];
}>();

const reason = ref('');
const localError = ref('');
const reasonInput = ref<HTMLInputElement | null>(null);

function close(): void {
  if (!props.loading) emit('close');
}

function confirm(): void {
  const value = reason.value.trim();
  if (!value) {
    localError.value = 'Saisissez un motif de suppression.';
    reasonInput.value?.focus();
    return;
  }
  localError.value = '';
  emit('confirm', value);
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') close();
}

onMounted(async () => {
  document.addEventListener('keydown', handleKeydown);
  await nextTick();
  reasonInput.value?.focus();
});

onBeforeUnmount(() => document.removeEventListener('keydown', handleKeydown));
</script>

<template>
  <Teleport to="body">
    <div class="dialog-backdrop" @click.self="close">
      <section
        class="deletion-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="deletion-dialog-title"
        aria-describedby="deletion-dialog-description"
      >
        <header class="dialog-heading">
          <div>
            <span class="dialog-eyebrow">Confirmation requise</span>
            <h2 id="deletion-dialog-title">{{ title }}</h2>
          </div>
          <button type="button" class="dialog-close" aria-label="Fermer" @click="close">
            <AppIcon name="close" :size="18" />
          </button>
        </header>

        <form class="stack" @submit.prevent="confirm">
          <p id="deletion-dialog-description">{{ description }}</p>
          <p class="dialog-note">
            Cette opération est journalisée. Un motif administratif est obligatoire.
          </p>
          <label class="field" for="deletion-reason">
            <span>Motif de suppression</span>
            <input
              id="deletion-reason"
              ref="reasonInput"
              v-model="reason"
              type="text"
              maxlength="255"
              autocomplete="off"
              placeholder="ex. Doublon ou nettoyage du référentiel"
              :aria-invalid="Boolean(localError || error)"
            />
          </label>
          <p v-if="localError" class="error" role="alert">{{ localError }}</p>
          <p v-else-if="error" class="error" role="alert">{{ error }}</p>

          <div class="dialog-actions">
            <BaseButton variant="secondary" :disabled="loading" @click="close">
              Annuler
            </BaseButton>
            <BaseButton type="submit" variant="danger" :disabled="loading">
              <AppIcon name="trash" :size="17" />
              {{ loading ? 'Suppression…' : 'Confirmer la suppression' }}
            </BaseButton>
          </div>
        </form>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.dialog-backdrop {
  align-items: center;
  background: rgb(20 36 51 / 55%);
  display: flex;
  inset: 0;
  justify-content: center;
  padding: 1rem;
  position: fixed;
  z-index: 80;
}

.deletion-dialog {
  background: var(--color-surface);
  border: 1px solid var(--color-outline-strong);
  border-radius: var(--radius-lg);
  box-shadow: 0 1.5rem 4rem rgb(4 18 32 / 24%);
  inline-size: min(32rem, 100%);
  max-block-size: calc(100dvh - 2rem);
  overflow: auto;
  padding: 1.5rem;
}

.dialog-heading {
  align-items: flex-start;
  border-block-end: 1px solid var(--color-outline);
  display: flex;
  gap: 1rem;
  justify-content: space-between;
  margin-block-end: 1rem;
  padding-block-end: 1rem;
}

.dialog-heading h2 {
  font-size: 1.125rem;
  margin: 0.2rem 0 0;
}

.dialog-eyebrow {
  color: var(--color-error);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.dialog-close {
  align-items: center;
  background: transparent;
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-md);
  color: var(--color-text);
  display: inline-flex;
  justify-content: center;
  min-block-size: 44px;
  min-inline-size: 44px;
}

.deletion-dialog p {
  margin: 0;
}

.dialog-note {
  background: var(--color-surface-secondary);
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-md);
  color: var(--color-muted);
  font-size: 0.8125rem;
  padding: 0.75rem;
}

.dialog-actions {
  border-block-start: 1px solid var(--color-outline);
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: flex-end;
  padding-block-start: 1rem;
}

@media (max-width: 520px) {
  .dialog-actions {
    flex-direction: column-reverse;
  }

  .dialog-actions :deep(.base-button) {
    inline-size: 100%;
  }
}
</style>
