<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import type {
  DiplomeListItem,
  DocumentStatus,
  ImportResult,
  PageResponse,
} from '@diplome/api-client';
import { saveDownload } from '@diplome/api-client';
import { BaseButton, StatusBadge, formatDateOnly } from '@diplome/ui';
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
  <section>
    <div class="page-header">
      <div>
        <h1>Diplômes</h1>
        <p class="muted">Recherche, signature, QR et cycle de vie des diplômes.</p>
      </div>
      <div class="actions">
        <RouterLink class="create-link" to="/diplomes/nouveau">Nouveau diplôme</RouterLink>
        <BaseButton variant="secondary" @click="fileInput?.click()">Importer CSV</BaseButton>
        <BaseButton @click="downloadArchive">Télécharger les QR</BaseButton>
        <input ref="fileInput" class="hidden" type="file" accept=".csv,text/csv" @change="importCsv" />
      </div>
    </div>

    <div class="panel">
      <form class="toolbar" @submit.prevent="load(0)">
        <input v-model="filters.q" placeholder="Numéro, matricule, nom…" />
        <select v-model="filters.status">
          <option value="">Tous les statuts</option>
          <option value="VALID">Valides</option>
          <option value="REVOKED">Révoqués</option>
          <option value="REPLACED">Remplacés</option>
        </select>
        <select v-model="filters.signed">
          <option value="">Signature indifférente</option>
          <option value="true">Signés</option>
          <option value="false">Non signés</option>
        </select>
        <label class="checkbox">
          <input v-model="filters.includeDeleted" type="checkbox" />
          Inclure les supprimés
        </label>
        <BaseButton type="submit" :disabled="loading">Rechercher</BaseButton>
      </form>

      <p v-if="error" class="error">{{ error }}</p>
      <div v-if="importResult" class="success">
        {{ importResult.imported }} importé(s), {{ importResult.skipped }} ignoré(s).
        <span v-if="importResult.errors.length">
          Dernière erreur ligne {{ importResult.errors[0]?.row }} :
          {{ importResult.errors[0]?.message }}
        </span>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Numéro</th>
              <th>Titulaire</th>
              <th>Formation</th>
              <th>Statut</th>
              <th>Signature</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in page?.content ?? []" :key="item.id">
              <td>
                <RouterLink :to="`/diplomes/${item.id}`" class="number-link">
                  {{ item.numero }}
                </RouterLink>
                <small>{{ item.documentId }}</small>
              </td>
              <td>
                <strong>{{ item.nom }}</strong>
                <small>{{ item.matricule }}</small>
              </td>
              <td>
                {{ item.typeDescription }}
                <small>{{ item.session }} · {{ formatDateOnly(item.anneeDelivrance) }}</small>
              </td>
              <td><StatusBadge :status="item.status ?? 'VALID'" /></td>
              <td>
                <span :class="item.signed ? 'ok' : 'pending'">
                  {{ item.signed ? 'Signé' : 'En attente' }}
                </span>
                <small v-if="item.signedAt">{{ formatDateOnly(item.signedAt) }}</small>
              </td>
              <td class="row-actions">
                <RouterLink :to="`/diplomes/${item.id}`">Ouvrir</RouterLink>
                <button v-if="!item.signed && !item.deleted" @click="removeDiploma(item)">
                  Supprimer
                </button>
              </td>
            </tr>
            <tr v-if="!loading && !page?.content.length">
              <td colspan="6" class="empty">Aucun diplôme ne correspond aux critères.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="page" class="pager">
        <BaseButton
          variant="secondary"
          :disabled="page.first || loading"
          @click="load(page.page - 1)"
        >
          Précédent
        </BaseButton>
        <span>Page {{ page.page + 1 }} / {{ Math.max(page.totalPages, 1) }}</span>
        <BaseButton
          variant="secondary"
          :disabled="page.last || loading"
          @click="load(page.page + 1)"
        >
          Suivant
        </BaseButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hidden {
  display: none;
}

.create-link {
  background: #173f6b;
  border-radius: 0.65rem;
  color: white;
  font-weight: 700;
  padding: 0.7rem 1rem;
  text-decoration: none;
}

.checkbox {
  align-items: center;
  display: flex;
  font-size: 0.85rem;
  gap: 0.4rem;
}

.table-wrap {
  overflow-x: auto;
}

td small {
  color: #728093;
  display: block;
  font-size: 0.72rem;
  margin-top: 0.25rem;
}

.number-link {
  color: #173f6b;
  font-weight: 800;
  text-decoration: none;
}

.ok {
  color: #17643a;
  font-weight: 700;
}

.pending {
  color: #9a6100;
  font-weight: 700;
}

.row-actions {
  white-space: nowrap;
}

.row-actions button {
  background: none;
  border: 0;
  color: #a32832;
  cursor: pointer;
  margin-left: 0.7rem;
}

.pager {
  align-items: center;
  display: flex;
  gap: 1rem;
  justify-content: center;
  padding-top: 1rem;
}
</style>
