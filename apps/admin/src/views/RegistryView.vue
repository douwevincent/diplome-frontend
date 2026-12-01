<script setup lang="ts">
import { ref } from 'vue';
import { saveDownload } from '@diplome/api-client';
import { BaseButton } from '@diplome/ui';
import { api } from '../services/api';

const error = ref('');
const message = ref('');
const loading = ref(false);

async function download(kind: 'snapshot' | 'trust'): Promise<void> {
  loading.value = true;
  error.value = '';
  message.value = '';
  try {
    const file =
      kind === 'snapshot'
        ? await api.downloadRegistrySnapshot()
        : await api.downloadTrustBundle();
    saveDownload(file);
    message.value =
      kind === 'snapshot'
        ? 'Instantané signé du registre téléchargé.'
        : 'Bundle de confiance téléchargé.';
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Téléchargement impossible';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <section>
    <div class="page-header">
      <div>
        <h1>Registre et clés</h1>
        <p class="muted">Fichiers signés à distribuer aux postes de vérification.</p>
      </div>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="message" class="success">{{ message }}</p>

    <div class="download-grid">
      <article class="panel">
        <h2>Bundle de confiance</h2>
        <p>Contient les clés publiques active, historiques et révoquées.</p>
        <BaseButton :disabled="loading" @click="download('trust')">
          Télécharger le bundle
        </BaseButton>
      </article>
      <article class="panel">
        <h2>Instantané du registre</h2>
        <p>Produit une nouvelle version signée avec les statuts courants.</p>
        <BaseButton :disabled="loading" @click="download('snapshot')">
          Exporter le registre
        </BaseButton>
      </article>
    </div>
  </section>
</template>

<style scoped>
.download-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.download-grid h2 {
  margin-top: 0;
}

.download-grid p {
  color: #667487;
  min-height: 3rem;
}

@media (max-width: 800px) {
  .download-grid {
    grid-template-columns: 1fr;
  }
}
</style>
