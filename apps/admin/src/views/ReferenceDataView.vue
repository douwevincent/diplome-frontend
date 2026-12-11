<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import type { ReferenceKind, ReferenceResource } from '@diplome/api-client';
import { AppIcon, BaseButton, BaseDialog } from '@diplome/ui';
import ConfirmActionDialog from '../components/ConfirmActionDialog.vue';
import {
  activeReferenceCount,
  filterReferenceItems,
  isReferenceKind,
  referenceContext,
  referenceSections,
  type ReferenceCollection,
} from '../referenceData';
import { api } from '../services/api';

interface ReferenceEditor {
  kind: ReferenceKind;
  id: number | null;
  code: string;
  label: string;
  labelEn: string;
  departementId: string;
  specialiteId: string;
  typeDiplomeId: string;
}

interface PendingDelete {
  item: ReferenceResource;
  kind: ReferenceKind;
}

const route = useRoute();
const includeDeleted = ref(false);
const query = ref('');
const departementFilter = ref('');
const typeDiplomeFilter = ref('');
const error = ref('');
const message = ref('');
const formError = ref('');
const deleteError = ref('');
const loading = ref(false);
const saving = ref(false);
const deleting = ref(false);
const restoring = ref(false);
const showEditor = ref(false);
const pendingDelete = ref<PendingDelete | null>(null);
const pendingRestore = ref<ReferenceResource | null>(null);
const restoreError = ref('');
const references = reactive<ReferenceCollection>({
  departements: [],
  specialites: [],
  'types-diplomes': [],
  parcours: [],
});
const editor = reactive<ReferenceEditor>({
  kind: 'departements',
  id: null,
  code: '',
  label: '',
  labelEn: '',
  departementId: '',
  specialiteId: '',
  typeDiplomeId: '',
});

const activeKind = computed<ReferenceKind>(() =>
  isReferenceKind(route.params.kind) ? route.params.kind : 'departements',
);
const activeSection = computed(
  () =>
    referenceSections.find((section) => section.kind === activeKind.value) ??
    referenceSections[0]!,
);
const filteredItems = computed(() =>
  filterReferenceItems(activeKind.value, references[activeKind.value], references, {
    departementId: departementFilter.value,
    includeDeleted: includeDeleted.value,
    query: query.value,
    typeDiplomeId: typeDiplomeFilter.value,
  }),
);
const editorTitle = computed(() =>
  editor.id === null
    ? `${activeSection.value.article === 'la' ? 'Nouvelle' : 'Nouveau'} ${
        activeSection.value.singular
      }`
    : `Modifier ${activeSection.value.article} ${activeSection.value.singular}`,
);
const editorLabel = computed(() =>
  activeSection.value.labelKey === 'description'
    ? 'Libellé officiel (français)'
    : 'Intitulé (français)',
);
const editorLabelEn = computed(() =>
  activeSection.value.labelKey === 'description'
    ? 'Libellé officiel (anglais)'
    : 'Intitulé (anglais)',
);
const availableDepartements = computed(() =>
  references.departements.filter(
    (item) => !item.deleted || String(item.id) === editor.departementId,
  ),
);
const availableSpecialites = computed(() =>
  references.specialites.filter(
    (item) => !item.deleted || String(item.id) === editor.specialiteId,
  ),
);
const availableTypes = computed(() =>
  references['types-diplomes'].filter(
    (item) => !item.deleted || String(item.id) === editor.typeDiplomeId,
  ),
);
const deleteTitle = computed(() =>
  pendingDelete.value
    ? `Supprimer « ${pendingDelete.value.item.label} »`
    : 'Supprimer le référentiel',
);
const deleteDescription = computed(() =>
  pendingDelete.value
    ? `Cette action archive « ${pendingDelete.value.item.label} » et le rendra invisible dans les listes courantes.`
    : 'Cette action archive le référentiel sélectionné.',
);

function blankEditor(kind: ReferenceKind): ReferenceEditor {
  return {
    kind,
    id: null,
    code: '',
    label: '',
    labelEn: '',
    departementId: '',
    specialiteId: '',
    typeDiplomeId: '',
  };
}

function resetFilters(): void {
  query.value = '';
  departementFilter.value = '';
  typeDiplomeFilter.value = '';
}

function closeEditor(): void {
  showEditor.value = false;
  formError.value = '';
}

function openCreate(): void {
  Object.assign(editor, blankEditor(activeKind.value));
  showEditor.value = true;
  formError.value = '';
  error.value = '';
}

function openEdit(item: ReferenceResource): void {
  Object.assign(editor, {
    kind: activeKind.value,
    id: item.id,
    code: item.code ?? '',
    label: item.label,
    labelEn: item.labelEn ?? '',
    departementId: item.departementId ? String(item.departementId) : '',
    specialiteId: item.specialiteId ? String(item.specialiteId) : '',
    typeDiplomeId: item.typeDiplomeId ? String(item.typeDiplomeId) : '',
  });
  showEditor.value = true;
  formError.value = '';
  error.value = '';
}

function referenceName(kind: ReferenceKind, id: number | null | undefined): string {
  if (!id) return 'Référentiel supprimé';
  return references[kind].find((item) => item.id === id)?.label ?? 'Référentiel supprimé';
}

function contextText(kind: ReferenceKind, item: ReferenceResource): string {
  return referenceContext(kind, item, references).join(' · ');
}

function relatedCount(kind: ReferenceKind, item: ReferenceResource): number {
  if (kind === 'departements') {
    return references.specialites.filter(
      (entry) => !entry.deleted && entry.departementId === item.id,
    ).length;
  }

  if (kind === 'types-diplomes') {
    return references.parcours.filter(
      (entry) => !entry.deleted && entry.typeDiplomeId === item.id,
    ).length;
  }

  return 0;
}

function parcoursDepartement(item: ReferenceResource): string {
  const specialite = references.specialites.find((entry) => entry.id === item.specialiteId);
  return specialite?.departementId
    ? referenceName('departements', specialite.departementId)
    : 'Département indisponible';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [departements, specialites, types, parcours] = await Promise.all([
      api.listReference('departements', includeDeleted.value),
      api.listReference('specialites', includeDeleted.value),
      api.listReference('types-diplomes', includeDeleted.value),
      api.listReference('parcours', includeDeleted.value),
    ]);
    references.departements = departements;
    references.specialites = specialites;
    references['types-diplomes'] = types;
    references.parcours = parcours;
  } catch (caught) {
    error.value =
      caught instanceof Error ? caught.message : 'Chargement des référentiels impossible';
  } finally {
    loading.value = false;
  }
}

async function saveReference(): Promise<void> {
  const code = editor.code.trim();
  const label = editor.label.trim();
  const labelEn = editor.labelEn.trim();
  formError.value = '';

  if (editor.kind === 'parcours') {
    if (!Number(editor.specialiteId) || !Number(editor.typeDiplomeId)) {
      formError.value = 'Sélectionnez une spécialité et un type de diplôme.';
      return;
    }
  } else if (!code || !label) {
    formError.value = 'Le code et le libellé sont obligatoires.';
    return;
  } else if (editor.kind === 'specialites' && !Number(editor.departementId)) {
    formError.value = 'Sélectionnez le département de la spécialité.';
    return;
  }

  saving.value = true;
  message.value = '';
  try {
    if (editor.kind === 'departements') {
      const payload = { code, intitule: label, intituleEn: labelEn };
      if (editor.id === null) await api.createReference('departements', payload);
      else await api.updateReference('departements', editor.id, payload);
    } else if (editor.kind === 'specialites') {
      const payload = {
        code,
        intitule: label,
        intituleEn: labelEn,
        departementId: Number(editor.departementId),
      };
      if (editor.id === null) await api.createReference('specialites', payload);
      else await api.updateReference('specialites', editor.id, payload);
    } else if (editor.kind === 'types-diplomes') {
      const payload = { code, description: label, descriptionEn: labelEn };
      if (editor.id === null) await api.createReference('types-diplomes', payload);
      else await api.updateReference('types-diplomes', editor.id, payload);
    } else {
      const payload = {
        specialiteId: Number(editor.specialiteId),
        typeDiplomeId: Number(editor.typeDiplomeId),
      };
      if (editor.id === null) await api.createReference('parcours', payload);
      else await api.updateReference('parcours', editor.id, payload);
    }

    message.value = `Référentiel ${editor.id === null ? 'créé' : 'modifié'}.`;
    showEditor.value = false;
    await load();
  } catch (caught) {
    formError.value =
      caught instanceof Error ? caught.message : 'Enregistrement impossible';
  } finally {
    saving.value = false;
  }
}

function askDelete(item: ReferenceResource): void {
  pendingDelete.value = { item, kind: activeKind.value };
  deleteError.value = '';
}

async function confirmDelete(reason: string): Promise<void> {
  if (!pendingDelete.value) return;

  deleting.value = true;
  deleteError.value = '';
  try {
    await api.deleteReference(
      pendingDelete.value.kind,
      pendingDelete.value.item.id,
      reason,
    );
    pendingDelete.value = null;
    message.value = 'Référentiel supprimé.';
    await load();
  } catch (caught) {
    deleteError.value =
      caught instanceof Error ? caught.message : 'Suppression impossible';
  } finally {
    deleting.value = false;
  }
}

function askRestore(item: ReferenceResource): void {
  pendingRestore.value = item;
  restoreError.value = '';
}

function closeRestore(): void {
  if (restoring.value) return;
  pendingRestore.value = null;
  restoreError.value = '';
}

async function confirmRestore(): Promise<void> {
  if (!pendingRestore.value) return;
  restoring.value = true;
  restoreError.value = '';
  message.value = '';
  try {
    await api.restoreReference(activeKind.value, pendingRestore.value.id);
    pendingRestore.value = null;
    message.value = 'Référentiel restauré.';
    await load();
  } catch (caught) {
    restoreError.value =
      caught instanceof Error ? caught.message : 'Restauration impossible';
  } finally {
    restoring.value = false;
  }
}

watch(activeKind, () => {
  resetFilters();
  closeEditor();
  pendingDelete.value = null;
  pendingRestore.value = null;
  error.value = '';
  message.value = '';
});

onMounted(load);
</script>

<template>
  <section class="references-page">
    <section class="reference-section-heading" aria-labelledby="references-title">
      <div class="reference-section-title">
        <div>
          <h1 id="references-title">Référentiels</h1>
          <p>Structure académique officielle utilisée pour l’émission des diplômes.</p>
        </div>
        <BaseButton variant="secondary" :disabled="loading" @click="load">
          <AppIcon name="refresh" :size="17" />
          Actualiser
        </BaseButton>
      </div>

      <nav class="reference-tabs" aria-label="Sous-sections des référentiels">
        <RouterLink
          v-for="section in referenceSections"
          :key="section.kind"
          :to="`/referentiels/${section.kind}`"
          class="reference-tab"
          :class="{ 'is-current': section.kind === activeKind }"
          :aria-current="section.kind === activeKind ? 'page' : undefined"
        >
          <span>{{ section.title }}</span>
          <span class="tab-count">{{ activeReferenceCount(section.kind, references) }}</span>
        </RouterLink>
      </nav>
    </section>

    <p v-if="error" class="error" role="alert">
      <AppIcon name="alert" :size="18" />
      <span>{{ error }}</span>
    </p>
    <p v-if="message" class="success" role="status">
      <AppIcon name="check" :size="18" />
      <span>{{ message }}</span>
    </p>

    <section class="entity-heading" :aria-labelledby="`${activeKind}-title`">
      <div>
        <h2 :id="`${activeKind}-title`">{{ activeSection.title }}</h2>
        <p>{{ activeSection.description }}</p>
      </div>
      <BaseButton @click="openCreate">
        <AppIcon name="plus" :size="17" />
        Ajouter {{ activeSection.article === 'la' ? 'une' : 'un' }}
        {{ activeSection.singular }}
      </BaseButton>
    </section>

    <search :aria-label="`Filtrer les ${activeSection.title.toLocaleLowerCase('fr')}`">
      <form class="reference-filter-panel" @submit.prevent="load">
        <label class="field filter-query" for="reference-query">
          <span>Rechercher</span>
          <input
            id="reference-query"
            v-model="query"
            type="search"
            :placeholder="activeSection.searchPlaceholder"
            autocomplete="off"
            spellcheck="false"
          />
        </label>

        <label
          v-if="activeKind === 'specialites' || activeKind === 'parcours'"
          class="field filter-select"
          for="reference-departement-filter"
        >
          <span>Département</span>
          <select id="reference-departement-filter" v-model="departementFilter">
            <option value="">Tous les départements</option>
            <option
              v-for="departement in references.departements.filter((item) => !item.deleted)"
              :key="departement.id"
              :value="String(departement.id)"
            >
              {{
                activeKind === 'parcours' && departement.code
                  ? departement.code
                  : departement.label
              }}
            </option>
          </select>
        </label>

        <label
          v-if="activeKind === 'parcours'"
          class="field filter-select"
          for="reference-type-filter"
        >
          <span>Type de diplôme</span>
          <select id="reference-type-filter" v-model="typeDiplomeFilter">
            <option value="">Tous les types</option>
            <option
              v-for="type in references['types-diplomes'].filter((item) => !item.deleted)"
              :key="type.id"
              :value="String(type.id)"
            >
              {{ type.label }}
            </option>
          </select>
        </label>

        <label class="checkbox-field filter-deleted" for="include-deleted-references">
          <input
            id="include-deleted-references"
            v-model="includeDeleted"
            type="checkbox"
          />
          <span>Afficher les éléments supprimés</span>
        </label>

        <BaseButton type="submit" variant="secondary" :disabled="loading">
          <AppIcon name="search" :size="17" />
          {{ activeSection.filterAction }}
        </BaseButton>
      </form>
    </search>

    <div class="reference-workspace">
      <section
        class="reference-table-card"
        :aria-label="`Tableau des ${activeSection.title.toLocaleLowerCase('fr')}`"
      >
        <p v-if="loading" class="loading-state">Chargement des référentiels…</p>
        <div class="table-region reference-table-region">
          <table class="data-table reference-table">
            <caption>Liste des {{ activeSection.title.toLocaleLowerCase('fr') }}</caption>
            <thead>
              <tr v-if="activeKind === 'departements'">
                <th scope="col">Code</th>
                <th scope="col">Intitulé</th>
                <th scope="col">Spécialités</th>
                <th scope="col" class="actions-heading">Actions</th>
              </tr>
              <tr v-else-if="activeKind === 'specialites'">
                <th scope="col">Code</th>
                <th scope="col">Intitulé</th>
                <th scope="col">Département</th>
                <th scope="col" class="actions-heading">Actions</th>
              </tr>
              <tr v-else-if="activeKind === 'types-diplomes'">
                <th scope="col">Code</th>
                <th scope="col">Libellé officiel</th>
                <th scope="col">Parcours liés</th>
                <th scope="col" class="actions-heading">Actions</th>
              </tr>
              <tr v-else>
                <th scope="col">Spécialité</th>
                <th scope="col">Département</th>
                <th scope="col">Type de diplôme</th>
                <th scope="col" class="actions-heading">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in filteredItems"
                :key="item.id"
                :class="{
                  'is-deleted-row': item.deleted,
                }"
              >
                <template v-if="activeKind === 'departements'">
                  <th scope="row" data-label="Code" class="reference-code">
                    {{ item.code || '—' }}
                  </th>
                  <td data-label="Intitulé">
                    <span :class="{ 'is-deleted': item.deleted }">{{ item.label }}</span>
                    <small v-if="item.labelEn" class="reference-translation">
                      {{ item.labelEn }}
                    </small>
                    <span v-if="item.deleted" class="deleted-badge">Supprimé</span>
                    <small
                      v-if="item.deleted && item.deletionReason"
                      class="deletion-reason"
                    >
                      Motif : {{ item.deletionReason }}
                    </small>
                  </td>
                  <td data-label="Spécialités">
                    {{ relatedCount(activeKind, item) }} spécialité(s)
                  </td>
                </template>

                <template v-else-if="activeKind === 'specialites'">
                  <th scope="row" data-label="Code" class="reference-code">
                    {{ item.code || '—' }}
                  </th>
                  <td data-label="Intitulé">
                    <span :class="{ 'is-deleted': item.deleted }">{{ item.label }}</span>
                    <small v-if="item.labelEn" class="reference-translation">
                      {{ item.labelEn }}
                    </small>
                    <span v-if="item.deleted" class="deleted-badge">Supprimé</span>
                    <small
                      v-if="item.deleted && item.deletionReason"
                      class="deletion-reason"
                    >
                      Motif : {{ item.deletionReason }}
                    </small>
                  </td>
                  <td data-label="Département">{{ contextText(activeKind, item) }}</td>
                </template>

                <template v-else-if="activeKind === 'types-diplomes'">
                  <th scope="row" data-label="Code" class="reference-code">
                    {{ item.code || '—' }}
                  </th>
                  <td data-label="Libellé officiel">
                    <span :class="{ 'is-deleted': item.deleted }">{{ item.label }}</span>
                    <small v-if="item.labelEn" class="reference-translation">
                      {{ item.labelEn }}
                    </small>
                    <span v-if="item.deleted" class="deleted-badge">Supprimé</span>
                    <small
                      v-if="item.deleted && item.deletionReason"
                      class="deletion-reason"
                    >
                      Motif : {{ item.deletionReason }}
                    </small>
                  </td>
                  <td data-label="Parcours liés">
                    {{ relatedCount(activeKind, item) }} parcours
                  </td>
                </template>

                <template v-else>
                  <th scope="row" data-label="Spécialité">
                    <span :class="{ 'is-deleted': item.deleted }">
                      {{ referenceName('specialites', item.specialiteId) }}
                    </span>
                    <span v-if="item.deleted" class="deleted-badge">Supprimé</span>
                    <small
                      v-if="item.deleted && item.deletionReason"
                      class="deletion-reason"
                    >
                      Motif : {{ item.deletionReason }}
                    </small>
                  </th>
                  <td data-label="Département">{{ parcoursDepartement(item) }}</td>
                  <td data-label="Type de diplôme">
                    {{ referenceName('types-diplomes', item.typeDiplomeId) }}
                  </td>
                </template>

                <td data-label="Actions">
                  <div class="row-actions reference-row-actions">
                    <button
                      v-if="!item.deleted"
                      type="button"
                      class="row-action row-action--icon"
                      aria-label="Modifier"
                      title="Modifier"
                      @click="openEdit(item)"
                    >
                      <AppIcon name="edit" :size="14" />
                    </button>
                    <button
                      v-if="!item.deleted"
                      type="button"
                      class="row-action row-action--danger row-action--icon"
                      aria-label="Supprimer"
                      title="Supprimer"
                      @click="askDelete(item)"
                    >
                      <AppIcon name="trash" :size="14" />
                    </button>
                    <button
                      v-if="item.deleted"
                      type="button"
                      class="row-action restore-action row-action--icon"
                      aria-label="Restaurer"
                      title="Restaurer"
                      @click="askRestore(item)"
                    >
                      <AppIcon name="refresh" :size="14" />
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="!loading && !filteredItems.length">
                <td colspan="4" class="empty">
                  {{
                    query || departementFilter || typeDiplomeFilter
                      ? 'Aucun résultat pour ces filtres.'
                      : 'Aucune donnée.'
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="reference-table-footer">
          <span>
            {{ filteredItems.length }} élément(s) affiché(s) sur
            {{ references[activeKind].length }}
          </span>
          <span>
            {{ includeDeleted ? 'Suppressions incluses' : 'Éléments actifs uniquement' }}
          </span>
        </footer>
      </section>

      <BaseDialog
        v-if="showEditor"
        :title="editorTitle"
        eyebrow="Édition du référentiel"
        :busy="saving"
        size="small"
        @close="closeEditor"
      >
        <form class="editor-form" @submit.prevent="saveReference">
          <template v-if="editor.kind === 'parcours'">
            <label class="field" for="parcours-specialite">
              <span>Spécialité</span>
              <select
                id="parcours-specialite"
                v-model="editor.specialiteId"
                required
                autofocus
              >
                <option value="">— Choisir une spécialité —</option>
                <option
                  v-for="specialite in availableSpecialites"
                  :key="specialite.id"
                  :value="String(specialite.id)"
                >
                  {{ specialite.label
                  }}{{ specialite.code ? ` (${specialite.code})` : '' }}
                </option>
              </select>
            </label>
            <label class="field" for="parcours-type">
              <span>Type de diplôme</span>
              <select id="parcours-type" v-model="editor.typeDiplomeId" required>
                <option value="">— Choisir un type de diplôme —</option>
                <option
                  v-for="type in availableTypes"
                  :key="type.id"
                  :value="String(type.id)"
                >
                  {{ type.label }}{{ type.code ? ` (${type.code})` : '' }}
                </option>
              </select>
            </label>
            <span class="field-hint">
              Un parcours associe une spécialité à un type de diplôme.
            </span>
          </template>

          <template v-else>
            <label class="field" for="reference-code">
              <span>Code</span>
              <input
                id="reference-code"
                v-model="editor.code"
                maxlength="255"
                autocomplete="off"
                spellcheck="false"
                placeholder="INFO"
                required
                autofocus
              />
              <span class="field-hint">
                Abréviation courte utilisée dans les parcours et les exports.
              </span>
            </label>
            <label class="field" for="reference-label">
              <span>{{ editorLabel }}</span>
              <input
                id="reference-label"
                v-model="editor.label"
                maxlength="255"
                autocomplete="off"
                :placeholder="
                  editor.kind === 'types-diplomes'
                    ? 'Ingénieur de conception'
                    : 'Informatique et Télécommunications'
                "
                required
              />
            </label>
            <label class="field" for="reference-label-en">
              <span>{{ editorLabelEn }}</span>
              <input
                id="reference-label-en"
                v-model="editor.labelEn"
                maxlength="255"
                autocomplete="off"
                :placeholder="
                  editor.kind === 'types-diplomes'
                    ? 'Engineering degree'
                    : 'Computer Science and Telecommunications'
                "
              />
              <span class="field-hint">
                Traduction facultative utilisée dans les documents bilingues.
              </span>
            </label>
            <label
              v-if="editor.kind === 'specialites'"
              class="field"
              for="reference-departement"
            >
              <span>Département</span>
              <select
                id="reference-departement"
                v-model="editor.departementId"
                required
              >
                <option value="">— Choisir un département —</option>
                <option
                  v-for="departement in availableDepartements"
                  :key="departement.id"
                  :value="String(departement.id)"
                >
                  {{ departement.label
                  }}{{ departement.code ? ` (${departement.code})` : '' }}
                </option>
              </select>
              <span class="field-hint">
                La modification est journalisée et s’applique aux nouveaux diplômes.
              </span>
            </label>
          </template>

          <p v-if="formError" class="error" role="alert">
            <AppIcon name="alert" :size="17" />
            <span>{{ formError }}</span>
          </p>

          <div class="dialog-actions">
            <BaseButton variant="secondary" :disabled="saving" @click="closeEditor">
              Annuler
            </BaseButton>
            <BaseButton type="submit" :disabled="saving">
              <AppIcon :name="editor.id === null ? 'plus' : 'check'" :size="17" />
              {{
                saving
                  ? 'Enregistrement…'
                  : editor.id === null
                    ? 'Créer'
                    : 'Enregistrer'
              }}
            </BaseButton>
          </div>
        </form>
      </BaseDialog>
    </div>

    <ConfirmActionDialog
      v-if="pendingDelete"
      :title="deleteTitle"
      :description="deleteDescription"
      confirm-label="Supprimer le référentiel"
      confirm-icon="trash"
      confirm-variant="danger"
      show-reason
      reason-required
      reason-label="Motif de suppression"
      reason-placeholder="ex. Doublon ou nettoyage du référentiel"
      note="Cette opération est journalisée. Un motif administratif est obligatoire."
      :error="deleteError"
      :loading="deleting"
      @close="pendingDelete = null"
      @confirm="confirmDelete"
    />

    <ConfirmActionDialog
      v-if="pendingRestore"
      :title="`Restaurer « ${pendingRestore.label} »`"
      description="Le référentiel sera de nouveau proposé dans les listes et les formulaires."
      confirm-label="Restaurer"
      confirm-icon="refresh"
      :show-reason="false"
      :error="restoreError"
      :loading="restoring"
      @close="closeRestore"
      @confirm="confirmRestore"
    />
  </section>
</template>

<style scoped>
.references-page {
  display: grid;
  gap: 1.5rem;
}

.reference-section-heading {
  border-block-end: 1px solid var(--color-outline);
  display: grid;
  gap: 1rem;
}

.reference-section-title {
  align-items: center;
  display: flex;
  gap: 1rem;
  justify-content: space-between;
}

.reference-section-title h1 {
  font-size: clamp(1.65rem, 3vw, 2.125rem);
  letter-spacing: -0.02em;
  line-height: 1.18;
  margin-block-end: 0.25rem;
}

.reference-section-title p,
.entity-heading p {
  color: var(--color-muted);
  margin: 0;
}

.reference-tabs {
  display: flex;
  gap: 0.25rem;
  margin-block-end: -1px;
  overflow-x: auto;
  scrollbar-gutter: stable;
}

.reference-tab {
  align-items: center;
  border-block-end: 2px solid transparent;
  color: var(--color-muted);
  display: inline-flex;
  flex: none;
  font-size: 0.8125rem;
  font-weight: 600;
  gap: 0.5rem;
  min-block-size: 44px;
  padding: 0.625rem 1rem;
  text-decoration: none;
  white-space: nowrap;
}

.reference-tab:hover {
  color: var(--color-text);
}

.reference-tab.is-current {
  border-block-end-color: var(--color-primary);
  color: var(--color-primary);
}

.tab-count {
  background: var(--color-surface-secondary);
  border-radius: var(--radius-sm);
  color: var(--color-muted);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  min-inline-size: 1.6rem;
  padding: 0.15rem 0.4rem;
  text-align: center;
}

.reference-tab.is-current .tab-count {
  background: #eaf1ff;
  color: #003258;
}

.entity-heading {
  align-items: center;
  display: flex;
  gap: 1rem;
  justify-content: space-between;
}

.entity-heading h2 {
  font-size: 1.125rem;
  margin: 0 0 0.15rem;
}

.entity-heading p {
  font-size: 0.8125rem;
}

.reference-filter-panel {
  align-items: end;
  background: var(--color-surface);
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  padding: 1rem;
}

.filter-query {
  flex: 1 1 16rem;
}

.filter-select {
  flex: 0 1 15rem;
}

.filter-deleted {
  font-size: 0.8125rem;
}

.reference-filter-panel > :last-child {
  margin-inline-start: auto;
}

.reference-workspace {
  align-items: start;
  display: grid;
  gap: 1.5rem;
  grid-template-columns: minmax(0, 1fr);
}

.reference-table-card {
  background: var(--color-surface);
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  min-inline-size: 0;
  overflow: hidden;
}

.reference-table-region {
  border: 0;
  border-radius: 0;
}

.reference-table th,
.reference-table td {
  padding: 0.9rem 1rem;
}

.reference-table .reference-code {
  color: var(--color-primary);
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 0.75rem;
}

.actions-heading {
  text-align: end !important;
}

.reference-row-actions {
  flex-wrap: nowrap;
}

.restore-action {
  border-color: var(--color-secondary);
  color: var(--color-secondary);
}

.is-deleted-row {
  background: #f8fafc;
}

.is-deleted-row td,
.is-deleted-row th {
  color: var(--color-muted);
}

.is-deleted {
  color: var(--color-muted);
  text-decoration: line-through;
}

.deleted-badge {
  background: var(--color-error-surface);
  border-radius: var(--radius-sm);
  color: #8f151e;
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 600;
  margin-inline-start: 0.45rem;
  padding: 0.1rem 0.35rem;
  text-decoration: none;
  white-space: nowrap;
}

.deletion-reason {
  color: var(--color-error);
  display: block;
  font-size: 0.75rem;
  margin-block-start: 0.25rem;
}

.reference-translation {
  color: var(--color-muted);
  display: block;
  font-size: 0.75rem;
  margin-block-start: 0.2rem;
}

.reference-table-footer {
  align-items: center;
  background: var(--color-surface-secondary);
  border-block-start: 1px solid var(--color-outline);
  color: var(--color-muted);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.75rem;
  gap: 0.75rem;
  justify-content: space-between;
  padding: 0.75rem 1rem;
}

.loading-state {
  color: var(--color-muted);
  margin: 0;
  padding: 1rem;
}

.editor-form {
  display: grid;
  gap: 1rem;
}

@media (max-width: 899px) {
  .reference-section-title,
  .entity-heading {
    align-items: flex-start;
  }

  .reference-filter-panel > :last-child {
    margin-inline-start: 0;
  }

  .filter-query,
  .filter-select {
    flex-basis: 100%;
  }

  .reference-filter-panel > :last-child,
  .filter-deleted {
    flex: 1 1 auto;
  }
}

@media (max-width: 600px) {
  .reference-section-title {
    display: grid;
  }

  .reference-section-title :deep(.base-button),
  .entity-heading :deep(.base-button) {
    inline-size: 100%;
  }

  .entity-heading {
    display: grid;
  }

  .reference-filter-panel {
    align-items: stretch;
    display: grid;
  }

  .reference-filter-panel > :last-child {
    inline-size: 100%;
  }

  .reference-table .reference-row-actions {
    justify-content: flex-end;
  }
}
</style>
