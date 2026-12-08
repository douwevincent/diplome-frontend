<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import type {
  DiplomeListItem,
  DocumentStatus,
  ImportResult,
  PageResponse,
} from '@diplome/api-client';
import { saveDownload } from '@diplome/api-client';
import {
  AppIcon,
  BaseButton,
  StatusBadge,
  formatDateOnly,
} from '@diplome/ui';
import { api } from '../services/api';

const filters = reactive({
  q: '',
  status: '' as DocumentStatus | '',
  signed: '' as '' | 'true' | 'false',
  includeDeleted: false,
});
const page = ref<PageResponse<DiplomeListItem> | null>(null);
const loading = ref(false);
const error = ref('');
const importResult = ref<ImportResult | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);

async function load(pageNumber = 0): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    page.value = await api.listDiplomas({
      q: filters.q,
      status: filters.status || undefined,
      signed: filters.signed === '' ? undefined : filters.signed === 'true',
      includeDeleted: filters.includeDeleted,
      page: pageNumber,
      size: 20,
      sort: 'numero,asc',
    });
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Chargement impossible';
  } finally {
    loading.value = false;
  }
}

async function importCsv(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  error.value = '';
  try {
    importResult.value = await api.importCsv(file);
    await load();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Import impossible';
  } finally {
    input.value = '';
  }
}

async function downloadArchive(): Promise<void> {
  error.value = '';
  try {
    saveDownload(await api.downloadQrArchive(false));
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Téléchargement impossible';
  }
}

async function removeDiploma(item: DiplomeListItem): Promise<void> {
  const reason = prompt(`Motif de suppression de ${item.numero} ?`, 'Saisie administrative erronée');
  if (reason === null) return;
  try {
    await api.deleteDiploma(item.id, reason);
    await load(page.value?.page ?? 0);
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Suppression impossible';
  }
}

onMounted(() => load());
</script>

<template>
  <section class="diplomas-page">
    <div class="page-header">
      <div>
        <h1>Diplômes</h1>
        <p>Recherche, signature, QR et cycle de vie des diplômes.</p>
      </div>
      <div class="actions">
        <BaseButton variant="secondary" @click="fileInput?.click()">
          <AppIcon name="upload" :size="17" />
          Importer CSV
        </BaseButton>
        <BaseButton variant="secondary" @click="downloadArchive">
          <AppIcon name="download" :size="17" />
          Télécharger les QR
        </BaseButton>
        <RouterLink class="primary-link" to="/diplomes/nouveau">
          <AppIcon name="plus" :size="17" />
          Nouveau diplôme
        </RouterLink>
        <input
          ref="fileInput"
          class="visually-hidden"
          type="file"
          accept=".csv,text/csv"
          aria-label="Sélectionner un fichier CSV à importer"
          @change="importCsv"
        />
      </div>
    </div>

    <p v-if="error" class="error" role="alert">
      <AppIcon name="alert" :size="18" />
      <span>{{ error }}</span>
    </p>
    <p v-if="importResult" class="success" role="status">
      <AppIcon name="check" :size="18" />
      <span>
        {{ importResult.imported }} importé(s), {{ importResult.skipped }} ignoré(s).
        <template v-if="importResult.errors.length">
          Dernière erreur ligne {{ importResult.errors[0]?.row }} :
          {{ importResult.errors[0]?.message }}
        </template>
      </span>
    </p>

    <search aria-label="Rechercher un diplôme">
      <form id="diploma-search" class="panel search-panel" @submit.prevent="load(0)">
        <label class="field" for="diploma-query">
          <span>Rechercher un diplôme</span>
          <input
            id="diploma-query"
            v-model="filters.q"
            name="q"
            type="search"
            placeholder="Numéro, matricule ou nom"
            autocomplete="off"
            spellcheck="false"
          />
        </label>
        <label class="field" for="diploma-status">
          <span>Statut</span>
          <select id="diploma-status" v-model="filters.status" name="status">
            <option value="">Tous les statuts</option>
            <option value="VALID">Valides</option>
            <option value="REVOKED">Révoqués</option>
            <option value="REPLACED">Remplacés</option>
          </select>
        </label>
        <label class="field" for="diploma-signature">
          <span>Signature</span>
          <select id="diploma-signature" v-model="filters.signed" name="signed">
            <option value="">Signature indifférente</option>
            <option value="true">Signés</option>
            <option value="false">Non signés</option>
          </select>
        </label>
        <div class="search-actions">
          <BaseButton type="submit" :disabled="loading">
            <AppIcon name="search" :size="17" />
            {{ loading ? 'Recherche…' : 'Rechercher' }}
          </BaseButton>
          <label class="checkbox-field" for="include-deleted">
            <input
              id="include-deleted"
              v-model="filters.includeDeleted"
              name="includeDeleted"
              type="checkbox"
            />
            <span>Inclure les supprimés</span>
          </label>
        </div>
      </form>
    </search>

    <div class="panel registry-panel">
      <div
        class="table-region"
        role="region"
        aria-labelledby="diploma-table-title"
        tabindex="0"
      >
        <table class="data-table">
          <caption id="diploma-table-title">Liste des diplômes</caption>
          <thead>
            <tr>
              <th scope="col">Numéro</th>
              <th scope="col">Titulaire</th>
              <th scope="col">Formation</th>
              <th scope="col">Mention</th>
              <th scope="col">Statut</th>
              <th scope="col">Signature</th>
              <th scope="col"><span class="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in page?.content ?? []" :key="item.id">
              <th scope="row" data-label="Numéro">
                <RouterLink :to="`/diplomes/${item.id}`" class="table-link">
                  {{ item.numero }}
                </RouterLink>
                <small class="mono">{{ item.documentId }}</small>
              </th>
              <td data-label="Titulaire">
                <strong>{{ item.nom }}</strong>
                <small class="mono">{{ item.matricule }}</small>
              </td>
              <td data-label="Formation">
                {{ item.typeDescription }}
                <small>{{ item.session }} · {{ formatDateOnly(item.anneeDelivrance) }}</small>
              </td>
              <td data-label="Mention">{{ item.mention }}</td>
              <td data-label="Statut"><StatusBadge :status="item.status" /></td>
              <td data-label="Signature">
                <span :class="['signature-state', item.signed ? 'is-signed' : 'is-pending']">
                  {{ item.signed ? 'Signé' : 'En attente' }}
                </span>
                <small v-if="item.signedAt">{{ formatDateOnly(item.signedAt) }}</small>
              </td>
              <td data-label="Actions">
                <div class="row-actions">
                  <RouterLink class="row-action" :to="`/diplomes/${item.id}`">
                    Ouvrir
                  </RouterLink>
                  <button
                    v-if="!item.signed && !item.deleted"
                    type="button"
                    class="row-action row-action--danger"
                    @click="removeDiploma(item)"
                  >
                    Supprimer
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!loading && !page?.content.length">
              <td colspan="7" class="empty">Aucun diplôme ne correspond aux critères.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="page" class="pager">
        <span class="pager__summary">
          {{ page.totalElements.toLocaleString('fr-FR') }} résultat(s) · Page
          {{ page.page + 1 }} sur {{ Math.max(page.totalPages, 1) }}
        </span>
        <div class="actions">
          <BaseButton
            variant="secondary"
            :disabled="page.first || loading"
            @click="load(page.page - 1)"
          >
            Précédent
          </BaseButton>
          <BaseButton
            variant="secondary"
            :disabled="page.last || loading"
            @click="load(page.page + 1)"
          >
            Suivant
          </BaseButton>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.diplomas-page {
  display: grid;
  gap: 1.5rem;
}

.primary-link {
  align-items: center;
  background: var(--color-primary);
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-md);
  color: #fff;
  display: inline-flex;
  font-size: 0.875rem;
  font-weight: 600;
  gap: 0.5rem;
  justify-content: center;
  min-block-size: 44px;
  padding: 0.65rem 1rem;
  text-decoration: none;
}

.primary-link:hover {
  background: var(--color-secondary);
}

.search-actions {
  align-items: flex-start;
  display: grid;
  gap: 0.35rem;
  justify-items: stretch;
}

.registry-panel {
  overflow: hidden;
  padding: 0;
}

.registry-panel > .table-region {
  border: 0;
  border-radius: 0;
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
</style>
