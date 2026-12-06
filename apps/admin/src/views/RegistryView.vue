<script setup lang="ts">
import { ref } from 'vue';
import { saveDownload } from '@diplome/api-client';
import { AppIcon, BaseButton } from '@diplome/ui';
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
  <section class="registry-page">
    <div class="page-header">
      <div>
        <h1>Registre et clés</h1>
        <p>Fichiers signés à distribuer aux postes de vérification.</p>
      </div>
    </div>

    <p v-if="error" class="error" role="alert">
      <AppIcon name="alert" :size="18" />
      <span>{{ error }}</span>
    </p>
    <p v-if="message" class="success" role="status">
      <AppIcon name="check" :size="18" />
      <span>{{ message }}</span>
    </p>

    <section class="download-grid" aria-label="Fichiers à distribuer">
      <article class="panel download-card">
        <div>
          <div class="download-icon">
            <AppIcon name="key" :size="26" />
          </div>
          <h2>Bundle de confiance</h2>
          <p>Contient les clés publiques active, historiques et révoquées.</p>
        </div>
        <dl class="summary-list">
          <div><dt>Contenu</dt><dd>Clés publiques</dd></div>
          <div><dt>Format</dt><dd>JWS signé</dd></div>
          <div><dt>Usage</dt><dd>Vérification hors ligne</dd></div>
        </dl>
        <BaseButton :disabled="loading" @click="download('trust')">
          <AppIcon name="download" :size="17" />
          Télécharger le bundle
        </BaseButton>
      </article>

      <article class="panel download-card">
        <div>
          <div class="download-icon">
            <AppIcon name="file" :size="26" />
          </div>
          <h2>Instantané du registre</h2>
          <p>Produit une nouvelle version signée avec les statuts courants.</p>
        </div>
        <dl class="summary-list">
          <div><dt>Contenu</dt><dd>Statuts des diplômes</dd></div>
          <div><dt>Format</dt><dd>JWS signé</dd></div>
          <div><dt>Usage</dt><dd>Contrôle de révocation</dd></div>
        </dl>
        <BaseButton variant="secondary" :disabled="loading" @click="download('snapshot')">
          <AppIcon name="download" :size="17" />
          Exporter le registre
        </BaseButton>
      </article>
    </section>

    <section class="panel security-panel" aria-labelledby="registry-security-title">
      <div class="security-heading">
        <div class="security-icon">
          <AppIcon name="shield" :size="24" />
        </div>
        <div>
          <h2 id="registry-security-title">Ne distribuez que des fichiers produits par le registre.</h2>
          <p>Les vérificateurs n’ont besoin d’aucun secret privé.</p>
        </div>
      </div>
      <ul class="security-list">
        <li><AppIcon name="check" :size="16" /> Clé racine publique uniquement</li>
        <li><AppIcon name="check" :size="16" /> Bundle de confiance signé</li>
        <li><AppIcon name="check" :size="16" /> Instantané signé</li>
        <li><AppIcon name="lock" :size="16" /> Aucun secret privé dans cette interface</li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.registry-page {
  display: grid;
  gap: 1.5rem;
}

.download-grid {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.download-card {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  justify-content: space-between;
}

.download-card h2 {
  font-size: 1.125rem;
  margin-block: 0.8rem 0.35rem;
}

.download-card p {
  color: var(--color-muted);
  margin: 0;
}

.download-icon,
.security-icon {
  align-items: center;
  background: var(--color-surface-secondary);
  border-radius: var(--radius-md);
  color: var(--color-primary);
  display: inline-flex;
  justify-content: center;
  min-block-size: 48px;
  min-inline-size: 48px;
}

.security-panel {
  display: grid;
  gap: 1.25rem;
}

.security-heading {
  align-items: flex-start;
  display: flex;
  gap: 0.9rem;
}

.security-heading h2 {
  font-size: 1.125rem;
  margin-block-end: 0.25rem;
}

.security-heading p {
  color: var(--color-muted);
  margin: 0;
}

.security-list {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  list-style: none;
  margin: 0;
  padding: 0;
}

.security-list li {
  align-items: center;
  display: flex;
  font-size: 0.8125rem;
  gap: 0.5rem;
}

.security-list svg {
  color: var(--color-success);
}

@media (max-width: 800px) {
  .download-grid,
  .security-list {
    grid-template-columns: 1fr;
  }
}
</style>
