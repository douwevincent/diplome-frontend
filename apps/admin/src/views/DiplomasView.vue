<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type {
  DiplomeDetail,
  DiplomeListItem,
  DocumentStatus,
  ImportResult,
  PageResponse,
  QrArchiveParams,
} from '@diplome/api-client';
import { saveDownload } from '@diplome/api-client';
import {
  AppIcon,
  BaseButton,
  StatusBadge,
  formatDateOnly,
} from '@diplome/ui';
import ConfirmActionDialog from '../components/ConfirmActionDialog.vue';
import DiplomaFormDialog from '../components/DiplomaFormDialog.vue';
import ExportQrDialog from '../components/ExportQrDialog.vue';
import ImportDiplomasDialog from '../components/ImportDiplomasDialog.vue';
import { api } from '../services/api';

const route = useRoute();
const router = useRouter();
const filters = reactive({
  q: '',
  status: '' as DocumentStatus | '',
  signed: '' as '' | 'true' | 'false',
  includeDeleted: false,
});
const page = ref<PageResponse<DiplomeListItem> | null>(null);
const loading = ref(false);
const qrArchiveDownloading = ref(false);
const showQrExport = ref(false);
const qrExportError = ref('');
const error = ref('');
const message = ref('');
const importResult = ref<ImportResult | null>(null);
const showImport = ref(false);
const showCreate = ref(route.query.nouveau === '1');
const editingDiploma = ref<DiplomeDetail | null>(null);
const pendingDelete = ref<DiplomeListItem | null>(null);
const deleteLoading = ref(false);
const deleteError = ref('');

const deleteTitle = computed(() =>
  pendingDelete.value
    ? `Supprimer le diplôme ${pendingDelete.value.numero}`
    : 'Supprimer le diplôme',
);
const deleteDescription = computed(() =>
  pendingDelete.value
    ? `Cette action archive le brouillon de ${pendingDelete.value.nom}. Il ne sera plus proposé dans les listes courantes.`
    : 'Cette action archive le diplôme sélectionné.',
);

watch(
  () => route.query.nouveau,
  (value) => {
    showCreate.value = value === '1';
  },
);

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

async function handleImported(result: ImportResult): Promise<void> {
  importResult.value = result;
  showImport.value = false;
  await load();
}

function openQrExport(): void {
  qrExportError.value = '';
  showQrExport.value = true;
}

function closeQrExport(): void {
  if (qrArchiveDownloading.value) return;
  showQrExport.value = false;
  qrExportError.value = '';
}

async function exportQrArchive(params: QrArchiveParams): Promise<void> {
  if (qrArchiveDownloading.value) return;
  qrArchiveDownloading.value = true;
  qrExportError.value = '';
  error.value = '';
  message.value = '';
  try {
    saveDownload(await api.downloadQrArchive(params));
    showQrExport.value = false;
    message.value = params.year
      ? `Archive des QR codes de ${params.year} téléchargée.`
      : 'Archive des QR codes en attente téléchargée.';
  } catch (caught) {
    qrExportError.value =
      caught instanceof Error ? caught.message : 'Téléchargement impossible';
  } finally {
    qrArchiveDownloading.value = false;
  }
}

function openCreate(): void {
  editingDiploma.value = null;
  if (route.query.nouveau !== '1') {
    void router.push({ path: '/diplomes', query: { ...route.query, nouveau: '1' } });
  }
  showCreate.value = true;
}

function closeCreate(): void {
  showCreate.value = false;
  if (route.query.nouveau === '1') {
    void router.replace({ path: '/diplomes' });
  }
}

async function openEdit(item: DiplomeListItem): Promise<void> {
  error.value = '';
  try {
    editingDiploma.value = await api.getDiploma(item.id);
  } catch (caught) {
    error.value =
      caught instanceof Error ? caught.message : 'Chargement du diplôme impossible';
  }
}

async function handleDiplomaSaved(diploma: DiplomeDetail): Promise<void> {
  const wasEditing = Boolean(editingDiploma.value);
  editingDiploma.value = null;
  showCreate.value = false;
  if (wasEditing) {
    message.value = 'Diplôme modifié.';
    await load(page.value?.page ?? 0);
  } else {
    await router.push(`/diplomes/${diploma.id}`);
  }
}

function askDelete(item: DiplomeListItem): void {
  pendingDelete.value = item;
  deleteError.value = '';
}

async function confirmDelete(reason: string): Promise<void> {
  if (!pendingDelete.value) return;
  deleteLoading.value = true;
  deleteError.value = '';
  message.value = '';
  try {
    await api.deleteDiploma(pendingDelete.value.id, reason);
    pendingDelete.value = null;
    message.value = 'Diplôme supprimé.';
    await load(page.value?.page ?? 0);
  } catch (caught) {
    deleteError.value =
      caught instanceof Error ? caught.message : 'Suppression impossible';
  } finally {
    deleteLoading.value = false;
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
        <BaseButton variant="secondary" @click="showImport = true">
          <AppIcon name="upload" :size="17" />
          Importer un fichier
        </BaseButton>
        <BaseButton variant="secondary" @click="openQrExport">
          <AppIcon name="download" :size="17" />
          Exporter les QR
        </BaseButton>
        <BaseButton @click="openCreate">
          <AppIcon name="plus" :size="17" />
          Nouveau diplôme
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
                <div class="row-actions diplomas-row-actions">
                  <RouterLink
                    class="row-action row-action--icon"
                    :to="`/diplomes/${item.id}`"
                    aria-label="Ouvrir"
                    title="Ouvrir"
                  >
                    <AppIcon name="eye" :size="14" />
                  </RouterLink>
                  <button
                    v-if="!item.signed && !item.deleted"
                    type="button"
                    class="row-action row-action--icon"
                    aria-label="Modifier"
                    title="Modifier"
                    @click="openEdit(item)"
                  >
                    <AppIcon name="edit" :size="14" />
                  </button>
                  <button
                    v-if="!item.signed && !item.deleted"
                    type="button"
                    class="row-action row-action--danger row-action--icon"
                    aria-label="Supprimer"
                    title="Supprimer"
                    @click="askDelete(item)"
                  >
                    <AppIcon name="trash" :size="14" />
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

    <ImportDiplomasDialog
      v-if="showImport"
      @close="showImport = false"
      @imported="handleImported"
    />

    <ExportQrDialog
      v-if="showQrExport"
      :loading="qrArchiveDownloading"
      :error="qrExportError"
      @close="closeQrExport"
      @submit="exportQrArchive"
    />

    <DiplomaFormDialog
      v-if="showCreate"
      :diploma="editingDiploma"
      @close="closeCreate"
      @saved="handleDiplomaSaved"
    />

    <DiplomaFormDialog
      v-if="editingDiploma"
      :diploma="editingDiploma"
      @close="editingDiploma = null"
      @saved="handleDiplomaSaved"
    />

    <ConfirmActionDialog
      v-if="pendingDelete"
      :title="deleteTitle"
      :description="deleteDescription"
      confirm-label="Supprimer le diplôme"
      confirm-icon="trash"
      confirm-variant="danger"
      show-reason
      reason-required
      reason-label="Motif de suppression"
      reason-placeholder="ex. Saisie administrative erronée"
      note="Cette opération est journalisée. Un motif administratif est obligatoire."
      :error="deleteError"
      :loading="deleteLoading"
      @close="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </section>
</template>

<style scoped>
.diplomas-page {
  display: grid;
  gap: 1.5rem;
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

.diplomas-row-actions {
  flex-wrap: nowrap;
}

.diplomas-row-actions > * {
  flex: none;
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
