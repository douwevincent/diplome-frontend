<script setup lang="ts">
import { ref } from 'vue';
import type { ImportResult } from '@diplome/api-client';
import { AppIcon, BaseButton, BaseDialog } from '@diplome/ui';
import { api } from '../services/api';

const emit = defineEmits<{
  close: [];
  imported: [result: ImportResult];
}>();

const selectedFile = ref<File | null>(null);
const loading = ref(false);
const error = ref('');

function selectFile(event: Event): void {
  selectedFile.value = (event.target as HTMLInputElement).files?.[0] ?? null;
}

async function submit(): Promise<void> {
  if (!selectedFile.value) {
    error.value = 'Sélectionnez un fichier CSV à importer.';
    return;
  }

  loading.value = true;
  error.value = '';
  try {
    emit('imported', await api.importCsv(selectedFile.value));
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Import impossible';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <BaseDialog
    title="Importer des diplômes"
    description="Ajoutez plusieurs diplômes depuis un fichier CSV validé par les services administratifs."
    eyebrow="Import administratif"
    :busy="loading"
    size="small"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="submit">
      <label class="field" for="diploma-import-file">
        <span>Fichier CSV</span>
        <input
          id="diploma-import-file"
          type="file"
          accept=".csv,text/csv"
          required
          autofocus
          @change="selectFile"
        />
      </label>
      <p class="dialog-note">
        Les lignes invalides ou déjà présentes sont ignorées et signalées après l’import.
      </p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="dialog-actions">
        <BaseButton variant="secondary" :disabled="loading" @click="emit('close')">
          Annuler
        </BaseButton>
        <BaseButton type="submit" :disabled="loading || !selectedFile">
          <AppIcon name="upload" :size="17" />
          {{ loading ? 'Import…' : 'Importer le fichier' }}
        </BaseButton>
      </div>
    </form>
  </BaseDialog>
</template>
