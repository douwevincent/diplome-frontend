<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import type {
  Etudiant,
  PageResponse,
  ReferenceKind,
  ReferenceResource,
} from '@diplome/api-client';
import { AppIcon, BaseButton, formatDateOnly } from '@diplome/ui';
import { api } from '../services/api';

interface ReferenceSection {
  kind: ReferenceKind;
  title: string;
  singular: string;
  article: 'le' | 'la';
  description: string;
  labelKey: 'intitule' | 'description';
}

interface ReferenceEditor {
  kind: ReferenceKind;
  id: number | null;
  code: string;
  label: string;
  departementId: string;
  specialiteId: string;
  typeDiplomeId: string;
}

const includeDeleted = ref(false);
const query = ref('');
const error = ref('');
const message = ref('');
const showEditor = ref(false);
const saving = ref(false);
const references = reactive<Record<ReferenceKind, ReferenceResource[]>>({
  departements: [],
  specialites: [],
  'types-diplomes': [],
  parcours: [],
});
const students = ref<PageResponse<Etudiant> | null>(null);
const editor = reactive<ReferenceEditor>({
  kind: 'departements',
  id: null,
  code: '',
  label: '',
  departementId: '',
  specialiteId: '',
  typeDiplomeId: '',
});

const sections: ReferenceSection[] = [
  {
    kind: 'departements',
    title: 'Départements',
    singular: 'département',
    article: 'le',
    description: 'Unités académiques auxquelles sont rattachés les parcours.',
    labelKey: 'intitule',
  },
  {
    kind: 'specialites',
    title: 'Spécialités',
    singular: 'spécialité',
    article: 'la',
    description: 'Filières proposées par l’établissement, rattachées à un département.',
    labelKey: 'intitule',
  },
  {
    kind: 'types-diplomes',
    title: 'Types de diplômes',
    singular: 'type de diplôme',
    article: 'le',
    description: 'Catégories de diplômes pouvant être délivrés.',
    labelKey: 'description',
  },
  {
    kind: 'parcours',
    title: 'Parcours',
    singular: 'parcours',
    article: 'le',
    description: 'Association entre une spécialité et un type de diplôme.',
    labelKey: 'intitule',
  },
];

const activeSection = computed(
  () =>
    sections.find((section) => section.kind === editor.kind) ??
    sections[0]!,
);
const editorTitle = computed(() =>
  editor.id === null
    ? `${activeSection.value.article === 'la' ? 'Nouvelle' : 'Nouveau'} ${
        activeSection.value.singular
      }`
    : `Modifier ${activeSection.value.article} ${activeSection.value.singular}`,
);
const editorLabel = computed(() =>
  activeSection.value.labelKey === 'description' ? 'Description' : 'Intitulé',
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

function blankEditor(kind: ReferenceKind): ReferenceEditor {
  return {
    kind,
    id: null,
    code: '',
    label: '',
    departementId: '',
    specialiteId: '',
    typeDiplomeId: '',
  };
}

function openCreate(kind: ReferenceKind): void {
  Object.assign(editor, blankEditor(kind));
  showEditor.value = true;
  error.value = '';
}

function openEdit(kind: ReferenceKind, item: ReferenceResource): void {
  Object.assign(editor, {
    kind,
    id: item.id,
    code: item.code ?? '',
    label: item.label,
    departementId: item.departementId ? String(item.departementId) : '',
    specialiteId: item.specialiteId ? String(item.specialiteId) : '',
    typeDiplomeId: item.typeDiplomeId ? String(item.typeDiplomeId) : '',
  });
  showEditor.value = true;
  error.value = '';
}

function closeEditor(): void {
  showEditor.value = false;
}

async function load(): Promise<void> {
  error.value = '';
  try {
    const [departements, specialites, types, parcours, studentPage] = await Promise.all([
      api.listReference('departements', includeDeleted.value),
      api.listReference('specialites', includeDeleted.value),
      api.listReference('types-diplomes', includeDeleted.value),
      api.listReference('parcours', includeDeleted.value),
      api.listStudents(query.value, includeDeleted.value),
    ]);
    references.departements = departements;
    references.specialites = specialites;
    references['types-diplomes'] = types;
    references.parcours = parcours;
    students.value = studentPage;
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Chargement impossible';
  }
}

async function saveReference(): Promise<void> {
  const code = editor.code.trim();
  const label = editor.label.trim();

  if (editor.kind === 'parcours') {
    const specialiteId = Number(editor.specialiteId);
    const typeDiplomeId = Number(editor.typeDiplomeId);
    if (!specialiteId || !typeDiplomeId) {
      error.value = 'Sélectionnez une spécialité et un type de diplôme.';
      return;
    }
  } else if (!code || !label) {
    error.value = 'Le code et le libellé sont obligatoires.';
    return;
  } else if (editor.kind === 'specialites' && !Number(editor.departementId)) {
    error.value = 'Sélectionnez le département de la spécialité.';
    return;
  }

  saving.value = true;
  error.value = '';
  message.value = '';
  try {
    if (editor.kind === 'departements') {
      const payload = { code, intitule: label };
      if (editor.id === null) await api.createReference('departements', payload);
      else await api.updateReference('departements', editor.id, payload);
    } else if (editor.kind === 'specialites') {
      const payload = {
        code,
        intitule: label,
        departementId: Number(editor.departementId),
      };
      if (editor.id === null) await api.createReference('specialites', payload);
      else await api.updateReference('specialites', editor.id, payload);
    } else if (editor.kind === 'types-diplomes') {
      const payload = { code, description: label };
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
    error.value = caught instanceof Error ? caught.message : 'Enregistrement impossible';
  } finally {
    saving.value = false;
  }
}

function referenceName(kind: ReferenceKind, id: number | null | undefined): string {
  if (!id) return 'Référentiel supprimé';
  return references[kind].find((item) => item.id === id)?.label ?? 'Référentiel supprimé';
}

function referenceContext(kind: ReferenceKind, item: ReferenceResource): string {
  if (kind === 'specialites' && item.departementId) {
    return `Département : ${referenceName('departements', item.departementId)}`;
  }
  if (kind === 'parcours') {
    return [
      referenceName('specialites', item.specialiteId),
      referenceName('types-diplomes', item.typeDiplomeId),
    ].join(' · ');
  }
  return '';
}

async function deleteReference(kind: ReferenceKind, item: ReferenceResource): Promise<void> {
  const reason = prompt(`Motif de suppression de « ${item.label} » ?`, 'Nettoyage du référentiel');
  if (reason === null) return;
  await perform(() => api.deleteReference(kind, item.id, reason), 'Référentiel supprimé.');
}

async function restoreReference(kind: ReferenceKind, item: ReferenceResource): Promise<void> {
  await perform(() => api.restoreReference(kind, item.id), 'Référentiel restauré.');
}

async function deleteStudent(student: Etudiant): Promise<void> {
  const reason = prompt(`Motif de suppression de ${student.nom} ?`, 'Création erronée');
  if (reason === null) return;
  await perform(() => api.deleteStudent(student.id, reason), 'Étudiant supprimé.');
}

async function perform(action: () => Promise<unknown>, success: string): Promise<void> {
  error.value = '';
  message.value = '';
  try {
    await action();
    message.value = success;
    await load();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Opération impossible';
  }
}

onMounted(load);
</script>

<template>
  <section class="references-page">
    <div class="page-header">
      <div>
        <h1>Référentiels et étudiants</h1>
        <p>Gérez les référentiels utilisés dans les diplômes et les parcours.</p>
      </div>
      <BaseButton variant="secondary" @click="load">
        <AppIcon name="refresh" :size="17" />
        Actualiser
      </BaseButton>
    </div>

    <p v-if="error" class="error" role="alert">
      <AppIcon name="alert" :size="18" />
      <span>{{ error }}</span>
    </p>
    <p v-if="message" class="success" role="status">
      <AppIcon name="check" :size="18" />
      <span>{{ message }}</span>
    </p>

    <search aria-label="Rechercher dans les référentiels et les étudiants">
      <form class="panel search-panel search-panel--compact" @submit.prevent="load">
        <label class="field" for="student-query">
          <span>Rechercher un étudiant</span>
          <input
            id="student-query"
            v-model="query"
            name="q"
            type="search"
            placeholder="Matricule ou nom de l’étudiant"
            autocomplete="off"
            spellcheck="false"
          />
        </label>
        <label class="checkbox-field" for="include-deleted-references">
          <input
            id="include-deleted-references"
            v-model="includeDeleted"
            name="includeDeleted"
            type="checkbox"
          />
          <span>Inclure les éléments supprimés</span>
        </label>
        <BaseButton type="submit">
          <AppIcon name="search" :size="17" />
          Rechercher
        </BaseButton>
      </form>
    </search>

    <div class="references-workspace" :class="{ 'has-editor': showEditor }">
      <div class="reference-grid" aria-label="Panneaux de référentiels">
        <article v-for="section in sections" :key="section.kind" class="panel reference-card">
          <div class="panel-heading">
            <div>
              <h2>{{ section.title }}</h2>
              <p class="section-description">{{ section.description }}</p>
            </div>
            <div class="reference-heading-actions">
              <span class="reference-count">{{ references[section.kind].length }}</span>
              <button
                type="button"
                class="row-action reference-create-action"
                @click="openCreate(section.kind)"
              >
                <AppIcon name="plus" :size="14" />
                Ajouter
              </button>
            </div>
          </div>
          <ul class="reference-list">
            <li v-for="item in references[section.kind]" :key="item.id">
              <div class="reference-item-copy">
                <span :class="{ 'is-deleted': item.deleted }">
                  {{ item.label }}
                  <small v-if="item.deleted">Supprimé</small>
                </span>
                <small v-if="item.code" class="reference-code">{{ item.code }}</small>
                <small v-if="referenceContext(section.kind, item)" class="reference-context">
                  {{ referenceContext(section.kind, item) }}
                </small>
                <small v-if="item.deleted && item.deletionReason" class="deletion-reason">
                  {{ item.deletionReason }}
                </small>
              </div>
              <div class="reference-actions">
                <button
                  v-if="!item.deleted"
                  type="button"
                  class="text-action"
                  @click="openEdit(section.kind, item)"
                >
                  Modifier
                </button>
                <button
                  v-if="!item.deleted"
                  type="button"
                  class="text-action text-action--danger"
                  @click="deleteReference(section.kind, item)"
                >
                  Supprimer
                </button>
                <button
                  v-if="item.deleted"
                  type="button"
                  class="text-action"
                  @click="restoreReference(section.kind, item)"
                >
                  Restaurer
                </button>
              </div>
            </li>
            <li v-if="!references[section.kind].length" class="muted">Aucune donnée.</li>
          </ul>
        </article>
      </div>

      <aside
        v-if="showEditor"
        class="panel reference-editor"
        aria-labelledby="reference-editor-title"
      >
        <div class="panel-heading editor-heading">
          <div>
            <span class="editor-eyebrow">{{ activeSection.title }}</span>
            <h2 id="reference-editor-title">{{ editorTitle }}</h2>
          </div>
          <BaseButton variant="ghost" aria-label="Fermer le formulaire" @click="closeEditor">
            <AppIcon name="close" :size="17" />
          </BaseButton>
        </div>
        <form class="stack" @submit.prevent="saveReference">
          <template v-if="editor.kind === 'parcours'">
            <label class="field" for="parcours-specialite">
              <span>Spécialité</span>
              <select
                id="parcours-specialite"
                v-model="editor.specialiteId"
                name="specialiteId"
                required
                autofocus
              >
                <option value="">— Choisir une spécialité —</option>
                <option
                  v-for="specialite in availableSpecialites"
                  :key="specialite.id"
                  :value="String(specialite.id)"
                >
                  {{ specialite.label }}{{ specialite.code ? ` (${specialite.code})` : '' }}
                </option>
              </select>
            </label>
            <label class="field" for="parcours-type">
              <span>Type de diplôme</span>
              <select
                id="parcours-type"
                v-model="editor.typeDiplomeId"
                name="typeDiplomeId"
                required
              >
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
                name="code"
                maxlength="255"
                autocomplete="off"
                spellcheck="false"
                placeholder="INFO"
                required
                autofocus
              />
            </label>
            <label class="field" for="reference-label">
              <span>{{ editorLabel }}</span>
              <input
                id="reference-label"
                v-model="editor.label"
                name="label"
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
            <label v-if="editor.kind === 'specialites'" class="field" for="reference-departement">
              <span>Département</span>
              <select
                id="reference-departement"
                v-model="editor.departementId"
                name="departementId"
                required
              >
                <option value="">— Choisir un département —</option>
                <option
                  v-for="departement in availableDepartements"
                  :key="departement.id"
                  :value="String(departement.id)"
                >
                  {{ departement.label }}{{ departement.code ? ` (${departement.code})` : '' }}
                </option>
              </select>
            </label>
            <span class="field-hint">
              Le code et le libellé sont limités à 255 caractères.
              <template v-if="editor.kind === 'specialites'">
                Le département est obligatoire.
              </template>
            </span>
          </template>
          <div class="editor-actions">
            <BaseButton type="submit" :disabled="saving">
              <AppIcon :name="editor.id === null ? 'plus' : 'check'" :size="17" />
              {{ saving ? 'Enregistrement…' : editor.id === null ? 'Créer' : 'Enregistrer' }}
            </BaseButton>
            <BaseButton variant="secondary" :disabled="saving" @click="closeEditor">
              Annuler
            </BaseButton>
          </div>
        </form>
      </aside>
    </div>

    <article class="panel students-panel" aria-labelledby="students-title">
      <div class="panel-heading">
        <h2 id="students-title">Étudiants</h2>
        <span class="muted">
          {{ students?.totalElements ?? 0 }} étudiant(s)
        </span>
      </div>
      <div class="table-region" role="region" aria-labelledby="students-title" tabindex="0">
        <table class="data-table">
          <caption>Liste des étudiants enregistrés</caption>
          <thead>
            <tr>
              <th scope="col">Matricule</th>
              <th scope="col">Nom</th>
              <th scope="col">Naissance</th>
              <th scope="col"><span class="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="student in students?.content ?? []" :key="student.id">
              <th scope="row" data-label="Matricule" class="mono">{{ student.matricule }}</th>
              <td data-label="Nom" :class="{ 'is-deleted': student.deleted }">
                {{ student.nom }}
                <small v-if="student.deleted">Supprimé</small>
              </td>
              <td data-label="Naissance">
                {{ formatDateOnly(student.dateDeNaissance) }} · {{ student.lieuDeNaissance }}
              </td>
              <td data-label="Actions">
                <button
                  v-if="!student.deleted"
                  type="button"
                  class="row-action row-action--danger"
                  @click="deleteStudent(student)"
                >
                  Supprimer
                </button>
              </td>
            </tr>
            <tr v-if="!students?.content.length">
              <td colspan="4" class="empty">Aucun étudiant trouvé.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </article>
  </section>
</template>

<style scoped>
.references-page {
  display: grid;
  gap: 1.5rem;
}

.references-workspace {
  align-items: start;
  display: grid;
  gap: 1.5rem;
  grid-template-columns: minmax(0, 1fr);
}

.references-workspace.has-editor {
  grid-template-columns: minmax(0, 2.2fr) minmax(18rem, 1fr);
}

.reference-grid {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.reference-card .panel-heading {
  align-items: flex-start;
}

.reference-card .panel-heading h2 {
  font-size: 1.125rem;
}

.section-description {
  color: var(--color-muted);
  font-size: 0.75rem;
  line-height: 1.45;
  margin: 0.25rem 0 0;
  max-inline-size: 34rem;
}

.reference-heading-actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: flex-end;
}

.reference-count {
  align-items: center;
  background: var(--color-surface-secondary);
  border-radius: var(--radius-sm);
  color: var(--color-muted);
  display: inline-flex;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  justify-content: center;
  min-block-size: 24px;
  min-inline-size: 28px;
}

.reference-create-action {
  gap: 0.3rem;
}

.reference-list {
  display: grid;
  gap: 0;
  list-style: none;
  margin: 0;
  padding: 0;
}

.reference-list li {
  align-items: start;
  border-block-end: 1px solid var(--color-outline);
  display: grid;
  gap: 1rem;
  grid-template-columns: minmax(0, 1fr) auto;
  min-block-size: 48px;
  padding-block: 0.65rem;
}

.reference-list li:last-child {
  border-block-end: 0;
}

.reference-item-copy {
  display: grid;
  gap: 0.15rem;
  min-inline-size: 0;
}

.reference-list small {
  display: block;
  font-size: 0.7rem;
  line-height: 1.35;
}

.reference-code {
  color: var(--color-muted);
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
}

.reference-context {
  color: var(--color-muted);
}

.is-deleted small {
  color: var(--color-error);
}

.is-deleted {
  color: var(--color-muted);
  text-decoration: line-through;
}

.deletion-reason {
  color: var(--color-error);
  max-inline-size: 32rem;
}

.reference-actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.8rem;
  justify-content: flex-end;
}

.reference-editor {
  position: sticky;
  inset-block-start: 1.5rem;
}

.editor-heading {
  align-items: flex-start;
}

.editor-heading > div {
  min-inline-size: 0;
}

.editor-heading h2 {
  font-size: 1.125rem;
}

.editor-eyebrow {
  color: var(--color-secondary);
  display: block;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  margin-block-end: 0.25rem;
  text-transform: uppercase;
}

.editor-actions {
  border-block-start: 1px solid var(--color-outline);
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  padding-block-start: 1rem;
}

.students-panel {
  overflow: hidden;
  padding: 0;
}

.students-panel .panel-heading {
  margin: 0;
  padding: 1rem 1.25rem;
}

.students-panel .table-region {
  border: 0;
  border-radius: 0;
}

@media (max-width: 1180px) {
  .references-workspace.has-editor {
    grid-template-columns: 1fr;
  }

  .reference-editor {
    position: static;
  }
}

@media (max-width: 900px) {
  .reference-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 700px) {
  .reference-list li {
    grid-template-columns: 1fr;
  }

  .reference-actions {
    justify-content: flex-start;
  }
}
</style>
