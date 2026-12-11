<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import type { QrArchiveParams } from '@diplome/api-client';
import { AppIcon, BaseButton, BaseDialog } from '@diplome/ui';

const props = withDefaults(
  defineProps<{
    loading?: boolean;
    error?: string;
    defaultYear?: number;
  }>(),
  {
    loading: false,
    error: '',
    defaultYear: () => new Date().getFullYear(),
  },
);

const emit = defineEmits<{
  close: [];
  submit: [params: QrArchiveParams];
}>();

const instanceId = useId();
const yearLabelId = `qr-export-year-label-${instanceId}`;
const yearHintId = `qr-export-year-hint-${instanceId}`;
const scope = ref<'year' | 'pending'>('year');
const year = ref(String(props.defaultYear));
const submitLabel = computed(() => {
  if (scope.value === 'pending') return 'Exporter les QR en attente';
  const value = Number(year.value);
  return Number.isInteger(value) && value >= 1000 && value <= 9999
    ? `Exporter l’année ${value}`
    : 'Exporter les QR codes';
});

function close(): void {
  if (!props.loading) emit('close');
}

function submit(): void {
  if (scope.value === 'pending') {
    emit('submit', { all: false });
    return;
  }

  const value = Number(year.value);
  if (!Number.isInteger(value) || value < 1000 || value > 9999) return;
  emit('submit', { year: value });
}
</script>

<template>
  <BaseDialog
    title="Exporter les QR codes"
    description="Choisissez une année de délivrance pour préparer son archive de QR codes."
    eyebrow="QR codes"
    size="small"
    :busy="loading"
    @close="close"
  >
    <form class="dialog-form" @submit.prevent="submit">
      <fieldset class="export-scope">
        <legend>Périmètre de l’export</legend>
        <label class="export-option">
          <input v-model="scope" type="radio" name="scope" value="year" />
          <span>
            <strong>Une année de délivrance</strong>
            <small>Exporte tous les QR codes délivrés pendant l’année choisie.</small>
          </span>
        </label>
        <label class="export-option">
          <input v-model="scope" type="radio" name="scope" value="pending" />
          <span>
            <strong>QR en attente de génération</strong>
            <small>Conserve l’export des diplômes qui ne sont pas encore traités.</small>
          </span>
        </label>
      </fieldset>

      <label v-if="scope === 'year'" class="field" for="qr-export-year">
        <span :id="yearLabelId">Année de délivrance</span>
        <input
          id="qr-export-year"
          v-model="year"
          name="year"
          type="number"
          inputmode="numeric"
          min="1000"
          max="9999"
          step="1"
          :aria-labelledby="yearLabelId"
          :aria-describedby="yearHintId"
          autofocus
          required
        />
        <span :id="yearHintId" class="field-hint">
          Saisissez une année à quatre chiffres, par exemple 2026.
        </span>
      </label>

      <p class="dialog-note">
        L’archive contiendra uniquement les QR codes des diplômes non supprimés délivrés
        durant cette année. Un diplôme non signé empêchera la génération de l’archive.
      </p>

      <p v-if="error" class="error" role="alert">
        <AppIcon name="alert" :size="18" />
        <span>{{ error }}</span>
      </p>
      <p v-if="loading" class="export-status" role="status">
        <AppIcon name="refresh" :size="17" />
        Préparation de l’archive en cours…
      </p>

      <div class="dialog-actions">
        <BaseButton variant="secondary" :disabled="loading" @click="close">
          Annuler
        </BaseButton>
        <BaseButton type="submit" :disabled="loading">
          <AppIcon name="download" :size="17" />
          {{ loading ? 'Préparation…' : submitLabel }}
        </BaseButton>
      </div>
    </form>
  </BaseDialog>
</template>

<style scoped>
.export-status {
  align-items: center;
  color: var(--color-secondary);
  display: flex;
  font-size: 0.8125rem;
  gap: 0.5rem;
  margin: 0;
}

.export-scope {
  border: 0;
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
}

.export-scope legend {
  color: var(--color-text);
  font-size: 0.8125rem;
  font-weight: 600;
  margin-block-end: 0.25rem;
  padding: 0;
}

.export-option {
  align-items: flex-start;
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-md);
  cursor: pointer;
  display: flex;
  gap: 0.65rem;
  min-block-size: 44px;
  padding: 0.7rem 0.85rem;
}

.export-option:has(input:checked) {
  background: var(--color-surface-secondary);
  border-color: var(--color-secondary);
}

.export-option input {
  accent-color: var(--color-secondary);
  background: transparent;
  border: 0;
  block-size: 18px;
  flex: none;
  inline-size: 18px;
  margin-block-start: 0.1rem;
  min-block-size: 18px;
  padding: 0;
}

.export-option span {
  display: grid;
  gap: 0.15rem;
}

.export-option strong {
  font-size: 0.8125rem;
}

.export-option small {
  color: var(--color-muted);
  font-size: 0.75rem;
}
</style>
