<script setup lang="ts">
import { computed, ref } from 'vue';
import type {
  ImportColumnMapping,
  ImportPreview,
  ImportResult,
  ImportSourceColumn,
} from '@diplome/api-client';
import { AppIcon, BaseButton, BaseDialog } from '@diplome/ui';
import { api } from '../services/api';
import { placeStudentFieldsFirst } from './importDiplomaFields';

const emit = defineEmits<{
  close: [];
  imported: [result: ImportResult];
}>();

const maxFileSize = 10 * 1024 * 1024;
const acceptedExtensions = ['.csv', '.xlsx'];

const selectedFile = ref<File | null>(null);
const preview = ref<ImportPreview | null>(null);
const mapping = ref<Record<string, string>>({});
const previewLoading = ref(false);
const importLoading = ref(false);
const error = ref('');

const busy = computed(() => previewLoading.value || importLoading.value);
const displayFields = computed(() => placeStudentFieldsFirst(preview.value?.fields ?? []));
const remainingRequired = computed(() =>
  (preview.value?.fields ?? []).filter((field) => field.required && !mapping.value[field.key]),
);
const duplicateSource = computed(() => {
  const used = Object.values(mapping.value).filter(Boolean);
  return new Set(used).size !== used.length;
});
const canImport = computed(
  () =>
    Boolean(selectedFile.value && preview.value) &&
    !busy.value &&
    remainingRequired.value.length === 0 &&
    !duplicateSource.value,
);

function selectedSource(fieldKey: string): string {
  return mapping.value[fieldKey] ?? '';
}

function sourceLabel(column: ImportSourceColumn): string {
  const name = column.name || `Colonne ${column.index + 1}`;
  const sample = column.sampleValues.find((value) => value.trim());
  return sample ? `${column.index + 1}. ${name} — ${sample}` : `${column.index + 1}. ${name}`;
}

function isSourceTaken(sourceIndex: string, fieldKey: string): boolean {
  return Object.entries(mapping.value).some(
    ([key, value]) => key !== fieldKey && value === sourceIndex,
  );
}

function resetPreview(): void {
  preview.value = null;
  mapping.value = {};
  error.value = '';
}

function validateFile(file: File): string {
  const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  if (!acceptedExtensions.includes(extension)) {
    return 'Sélectionnez un fichier CSV ou Excel au format .xlsx.';
  }
  if (file.size > maxFileSize) {
    return 'Le fichier dépasse la taille maximale de 10 Mo.';
  }
  return '';
}

async function loadPreview(file: File): Promise<void> {
  previewLoading.value = true;
  try {
    const result = await api.previewImport(file);
    if (selectedFile.value !== file) return;

    preview.value = result;
    mapping.value = Object.fromEntries(
      result.fields.map((field) => {
        const suggested = result.suggestedMapping[field.key];
        return [field.key, suggested === undefined ? '' : String(suggested)];
      }),
    );
  } catch (caught) {
    if (selectedFile.value !== file) return;
    error.value = caught instanceof Error ? caught.message : 'Analyse du fichier impossible';
  } finally {
    if (selectedFile.value === file) previewLoading.value = false;
  }
}

async function selectFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  selectedFile.value = file;
  resetPreview();

  if (!file) return;

  const validationError = validateFile(file);
  if (validationError) {
    error.value = validationError;
    selectedFile.value = null;
    input.value = '';
    return;
  }

  await loadPreview(file);
}

async function submit(): Promise<void> {
  if (!selectedFile.value || !preview.value) {
    error.value = 'Attendez la fin de l’analyse du fichier.';
    return;
  }
  if (remainingRequired.value.length) {
    error.value = 'Associez toutes les colonnes obligatoires avant de lancer l’import.';
    return;
  }
  if (duplicateSource.value) {
    error.value = 'Une même colonne ne peut pas alimenter plusieurs champs.';
    return;
  }

  const columns: ImportColumnMapping = {};
  for (const field of preview.value.fields) {
    const sourceIndex = mapping.value[field.key];
    if (sourceIndex) columns[field.key] = Number(sourceIndex);
  }

  importLoading.value = true;
  error.value = '';
  try {
    emit('imported', await api.importDiplomas(selectedFile.value, columns));
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Import impossible';
  } finally {
    importLoading.value = false;
  }
}
</script>

<template>
  <BaseDialog
    title="Importer des diplômes"
    description="Chargez un CSV UTF-8 ou un classeur Excel .xlsx, puis vérifiez la correspondance des colonnes."
    eyebrow="Import administratif"
    :busy="busy"
    size="large"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="submit">
      <label class="field" for="diploma-import-file">
        <span>Fichier source</span>
        <input
          id="diploma-import-file"
          type="file"
          accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          required
          autofocus
          :disabled="busy"
          @change="selectFile"
        />
        <span class="field-hint">CSV ou XLSX, 10 Mo maximum.</span>
      </label>

      <p v-if="previewLoading" class="notice" role="status">
        <AppIcon name="refresh" :size="18" />
        <span>Analyse des colonnes et du format du fichier…</span>
      </p>

      <section v-if="preview" class="import-review" aria-labelledby="import-review-title">
        <div class="import-review__summary">
          <div>
            <span class="import-review__eyebrow">Fichier détecté</span>
            <h3 id="import-review-title">
              {{ preview.format }}
              <template v-if="preview.sheet"> · feuille {{ preview.sheet }}</template>
            </h3>
          </div>
          <span class="import-review__filename">{{ selectedFile?.name }}</span>
        </div>

        <p v-if="remainingRequired.length" class="notice" role="status">
          <AppIcon name="alert" :size="18" />
          <span>
            {{ remainingRequired.length }} colonne(s) obligatoire(s) restent à associer.
          </span>
        </p>
        <p v-else class="success" role="status">
          <AppIcon name="check" :size="18" />
          <span>Les champs obligatoires sont associés. Vous pouvez lancer l’import.</span>
        </p>
        <p v-if="duplicateSource" class="error" role="alert">
          <AppIcon name="alert" :size="18" />
          <span>Une même colonne source est utilisée pour plusieurs champs.</span>
        </p>

        <div class="import-mapping">
          <label
            v-for="field in displayFields"
            :key="field.key"
            class="field import-mapping__field"
            :for="`import-mapping-${field.key}`"
          >
            <span>
              {{ field.label }}
              <small :class="{ 'is-required': field.required }">
                {{ field.required ? 'Obligatoire' : 'Facultatif' }}
              </small>
            </span>
            <select
              :id="`import-mapping-${field.key}`"
              v-model="mapping[field.key]"
              :required="field.required"
              :disabled="importLoading"
            >
              <option value="">Non associée</option>
              <option
                v-for="column in preview.sourceColumns"
                :key="column.index"
                :value="String(column.index)"
                :disabled="isSourceTaken(String(column.index), field.key)"
              >
                {{ sourceLabel(column) }}
              </option>
            </select>
            <span class="visually-hidden">
              Colonne associée au champ {{ field.label }} :
              {{ selectedSource(field.key) || 'aucune' }}
            </span>
          </label>
        </div>
      </section>

      <p class="dialog-note">
        Les lignes invalides ou déjà présentes sont ignorées et signalées après l’import. Pour
        Excel, la feuille « Diplomes » est utilisée en priorité.
      </p>
      <p v-if="error" class="error" role="alert">
        <AppIcon name="alert" :size="18" />
        <span>{{ error }}</span>
      </p>
      <div class="dialog-actions">
        <BaseButton type="button" variant="secondary" :disabled="busy" @click="emit('close')">
          Annuler
        </BaseButton>
        <BaseButton type="submit" :disabled="!canImport">
          <AppIcon name="upload" :size="17" />
          {{ importLoading ? 'Import…' : 'Importer les lignes associées' }}
        </BaseButton>
      </div>
    </form>
  </BaseDialog>
</template>

<style scoped>
.import-review {
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-lg);
  display: grid;
  gap: 1rem;
  padding: 1rem;
}

.import-review__summary {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: space-between;
}

.import-review__summary h3 {
  font-size: 1rem;
  margin: 0.15rem 0 0;
}

.import-review__eyebrow {
  color: var(--color-muted);
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.import-review__filename {
  color: var(--color-secondary);
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 0.75rem;
  max-inline-size: 100%;
  overflow-wrap: anywhere;
}

.import-mapping {
  display: grid;
  gap: 0.875rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.import-mapping__field > span:first-child {
  align-items: baseline;
  display: flex;
  gap: 0.4rem;
  justify-content: space-between;
}

.import-mapping__field small {
  color: var(--color-muted);
  font-size: 0.6875rem;
  font-weight: 500;
}

.import-mapping__field small.is-required {
  color: #8d5b0d;
  font-weight: 700;
}

@media (max-width: 640px) {
  .import-mapping {
    grid-template-columns: 1fr;
  }
}
</style>
