<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { DiplomeListItem, DiplomeStats } from '@diplome/api-client';
import {
  AppIcon,
  BaseButton,
  StatusBadge,
  formatDateOnly,
} from '@diplome/ui';
import ConfirmActionDialog from '../components/ConfirmActionDialog.vue';
import { api } from '../services/api';

const stats = ref<DiplomeStats | null>(null);
const recent = ref<DiplomeListItem[]>([]);
const error = ref('');
const message = ref('');
const loading = ref(false);
const showSignPending = ref(false);
const signPendingError = ref('');

const cards = computed(() => [
  {
    label: 'Diplômes actifs',
    value: stats.value?.valid ?? 0,
    tone: 'blue',
    detail: 'Titres valides inscrits au registre',
  },
  {
    label: 'En attente de signature',
    value: stats.value?.unsigned ?? 0,
    tone: 'amber',
    detail: 'Brouillons prêts à être signés',
  },
  {
    label: 'Révoqués',
    value: stats.value?.revoked ?? 0,
    tone: 'red',
    detail: 'Titres invalidés avec motif tracé',
  },
  {
    label: 'QR générés',
    value: stats.value?.generated ?? 0,
    tone: 'green',
    detail: 'Codes JWS disponibles pour impression',
  },
]);

async function load(): Promise<void> {
  error.value = '';
  try {
    const [nextStats, diplomas] = await Promise.all([
      api.getStats(),
      api.listDiplomas({ page: 0, size: 3, sort: 'id,desc' }),
    ]);
    stats.value = nextStats;
    recent.value = diplomas.content;
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Chargement impossible';
  }
}

async function signPending(): Promise<void> {
  loading.value = true;
  message.value = '';
  error.value = '';
  signPendingError.value = '';
  try {
    const result = await api.signPending();
    message.value = `${result.signed} diplôme(s) signé(s).`;
    showSignPending.value = false;
    await load();
  } catch (caught) {
    signPendingError.value =
      caught instanceof Error ? caught.message : 'Signature impossible';
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="dashboard-page">
    <div class="page-header">
      <div>
        <h1>Tableau de bord</h1>
        <p>Vue synthétique du registre local des diplômes.</p>
      </div>
      <div class="actions">
        <BaseButton variant="secondary" :disabled="loading" @click="load">
          <AppIcon name="refresh" :size="17" />
          Actualiser
        </BaseButton>
        <BaseButton :disabled="loading" @click="showSignPending = true">
          <AppIcon name="signature" :size="17" />
          {{ loading ? 'Signature…' : 'Signer les brouillons' }}
        </BaseButton>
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

    <div class="stats-grid" aria-label="Indicateurs du registre">
      <article v-for="card in cards" :key="card.label" class="stat-card" :data-tone="card.tone">
        <div class="stat-card__heading">
          <span>{{ card.label }}</span>
          <span class="stat-card__dot" aria-hidden="true" />
        </div>
        <strong>{{ card.value.toLocaleString('fr-FR') }}</strong>
        <p>{{ card.detail }}</p>
      </article>
    </div>

    <div class="dashboard-grid">
      <div class="dashboard-main">
        <section aria-labelledby="quick-actions-title">
          <h2 id="quick-actions-title" class="section-title">Actions fréquentes</h2>
          <div class="quick-grid">
            <RouterLink class="quick-card" to="/diplomes/nouveau">
              <div>
                <h3>Créer un diplôme</h3>
                <p>Saisir les données et préparer la signature.</p>
              </div>
              <span class="quick-card__link">
                Ouvrir le formulaire
                <AppIcon name="arrow-right" :size="15" />
              </span>
            </RouterLink>
            <RouterLink class="quick-card" to="/diplomes">
              <div>
                <h3>Gérer les QR codes</h3>
                <p>Rechercher, signer, télécharger ou révoquer.</p>
              </div>
              <span class="quick-card__link">
                Consulter la liste
                <AppIcon name="arrow-right" :size="15" />
              </span>
            </RouterLink>
            <RouterLink class="quick-card" to="/registre">
              <div>
                <h3>Exporter le registre</h3>
                <p>Produire un instantané signé pour les vérificateurs.</p>
              </div>
              <span class="quick-card__link">
                Accéder aux exports
                <AppIcon name="arrow-right" :size="15" />
              </span>
            </RouterLink>
          </div>
        </section>

        <section class="panel recent-panel" aria-labelledby="recent-title">
          <div class="panel-heading">
            <h2 id="recent-title">Diplômes récents</h2>
            <RouterLink class="text-action" to="/diplomes">Tout afficher</RouterLink>
          </div>
          <div
            class="table-region"
            role="region"
            aria-labelledby="recent-title"
            tabindex="0"
          >
            <table class="data-table">
              <caption>Diplômes récents enregistrés dans le registre</caption>
              <thead>
                <tr>
                  <th scope="col">Numéro</th>
                  <th scope="col">Titulaire</th>
                  <th scope="col">Formation</th>
                  <th scope="col">Statut</th>
                  <th scope="col">Signature</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in recent" :key="item.id">
                  <th scope="row" data-label="Numéro">
                    <RouterLink :to="`/diplomes/${item.id}`" class="table-link">
                      {{ item.numero }}
                    </RouterLink>
                  </th>
                  <td data-label="Titulaire">{{ item.nom }}</td>
                  <td data-label="Formation">
                    {{ item.typeDescription }}
                    <small>{{ item.session }}</small>
                  </td>
                  <td data-label="Statut">
                    <StatusBadge :status="item.status" />
                  </td>
                  <td data-label="Signature">
                    <span :class="['signature-state', item.signed ? 'is-signed' : 'is-pending']">
                      {{ item.signed ? 'Signé' : 'En attente' }}
                    </span>
                    <small v-if="item.signedAt">{{ formatDateOnly(item.signedAt) }}</small>
                  </td>
                </tr>
                <tr v-if="!recent.length">
                  <td colspan="5" class="empty">Aucun diplôme récent.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <aside class="dashboard-aside" aria-labelledby="registry-title">
        <article class="panel">
          <div class="panel-heading">
            <h2 id="registry-title">État du registre</h2>
          </div>
          <dl class="summary-list">
            <div>
              <dt>Documents</dt>
              <dd>{{ (stats?.total ?? 0).toLocaleString('fr-FR') }}</dd>
            </div>
            <div>
              <dt>Signés</dt>
              <dd>{{ (stats?.signed ?? 0).toLocaleString('fr-FR') }}</dd>
            </div>
            <div>
              <dt>Remplacés</dt>
              <dd>{{ (stats?.replaced ?? 0).toLocaleString('fr-FR') }}</dd>
            </div>
          </dl>
          <p class="server-note">
            <AppIcon name="shield" :size="17" />
            <span>Les modificatifs sont journalisés et protégés par la signature du registre.</span>
          </p>
          <RouterLink class="registry-link" to="/registre">Voir le registre</RouterLink>
        </article>
      </aside>
    </div>

    <ConfirmActionDialog
      v-if="showSignPending"
      title="Signer les brouillons en attente"
      description="Tous les diplômes prêts à être signés recevront une signature et un QR code."
      confirm-label="Signer les brouillons"
      confirm-icon="signature"
      :show-reason="false"
      :error="signPendingError"
      :loading="loading"
      @close="showSignPending = false"
      @confirm="signPending"
    />
  </section>
</template>

<style scoped>
.dashboard-page {
  display: grid;
  gap: 1.5rem;
}

.section-title {
  font-size: 1.125rem;
  margin-block: 0 0.75rem;
}

.recent-panel {
  padding: 0;
}

.recent-panel .panel-heading {
  margin: 0;
  padding: 1rem 1.25rem;
}

.recent-panel .table-region {
  border: 0;
  border-radius: 0 0 var(--radius-lg) var(--radius-lg);
}

.signature-state {
  font-size: 0.8125rem;
  font-weight: 600;
}

.signature-state.is-signed {
  color: var(--color-success);
}

.signature-state.is-pending {
  color: #8a5b0b;
}

.registry-link {
  align-items: center;
  border: 1px solid var(--color-outline-strong);
  border-radius: var(--radius-md);
  display: flex;
  font-size: 0.875rem;
  font-weight: 600;
  justify-content: center;
  margin-block-start: 1rem;
  min-block-size: 44px;
  text-decoration: none;
}

.registry-link:hover {
  background: var(--color-surface-secondary);
}
</style>
