<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { DiplomeStats } from '@diplome/api-client';
import { BaseButton } from '@diplome/ui';
import { api } from '../services/api';

const stats = ref<DiplomeStats | null>(null);
const error = ref('');
const message = ref('');
const loading = ref(false);

const cards = computed(() => [
  { label: 'Diplômes actifs', value: stats.value?.valid ?? 0, tone: 'blue' },
  { label: 'En attente de signature', value: stats.value?.unsigned ?? 0, tone: 'amber' },
  { label: 'Révoqués', value: stats.value?.revoked ?? 0, tone: 'red' },
  { label: 'QR générés', value: stats.value?.generated ?? 0, tone: 'green' },
]);

async function load(): Promise<void> {
  error.value = '';
  try {
    stats.value = await api.getStats();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Chargement impossible';
  }
}

async function signPending(): Promise<void> {
  loading.value = true;
  message.value = '';
  error.value = '';
  try {
    const result = await api.signPending();
    message.value = `${result.signed} diplôme(s) signé(s).`;
    await load();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Signature impossible';
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section>
    <div class="page-header">
      <div>
        <h1>Tableau de bord</h1>
        <p class="muted">Vue synthétique du registre local des diplômes.</p>
      </div>
      <div class="actions">
        <BaseButton variant="secondary" :disabled="loading" @click="load">Actualiser</BaseButton>
        <BaseButton :disabled="loading" @click="signPending">Signer les brouillons</BaseButton>
      </div>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="message" class="success">{{ message }}</p>

    <div class="stats-grid">
      <article v-for="card in cards" :key="card.label" class="stat-card" :data-tone="card.tone">
        <strong>{{ card.value }}</strong>
        <span>{{ card.label }}</span>
      </article>
    </div>

    <div class="panel quick-actions">
      <h2>Actions fréquentes</h2>
      <div class="actions">
        <RouterLink class="link-card" to="/diplomes/nouveau">
          <strong>Créer un diplôme</strong>
          <span>Saisir les données et préparer la signature.</span>
        </RouterLink>
        <RouterLink class="link-card" to="/diplomes">
          <strong>Gérer les QR codes</strong>
          <span>Rechercher, signer, télécharger ou révoquer.</span>
        </RouterLink>
        <RouterLink class="link-card" to="/registre">
          <strong>Exporter le registre</strong>
          <span>Produire un instantané signé pour les vérificateurs.</span>
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.stats-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-bottom: 1.2rem;
}

.stat-card {
  background: white;
  border-left: 5px solid #2f67a0;
  border-radius: 0.9rem;
  display: grid;
  gap: 0.4rem;
  padding: 1.2rem;
}

.stat-card strong {
  font-size: 2rem;
}

.stat-card[data-tone='amber'] {
  border-color: #d99719;
}

.stat-card[data-tone='red'] {
  border-color: #a32832;
}

.stat-card[data-tone='green'] {
  border-color: #288355;
}

.quick-actions h2 {
  margin-top: 0;
}

.link-card {
  background: #f4f7fa;
  border: 1px solid #dbe3ec;
  border-radius: 0.8rem;
  display: grid;
  flex: 1 1 220px;
  gap: 0.35rem;
  padding: 1rem;
  text-decoration: none;
}

.link-card span {
  color: #667487;
  font-size: 0.86rem;
}

@media (max-width: 1100px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
