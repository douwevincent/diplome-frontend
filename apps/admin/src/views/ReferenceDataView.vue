<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import type { Etudiant, PageResponse, ReferenceResource } from '@diplome/api-client';
import { AppIcon, BaseButton, formatDateOnly } from '@diplome/ui';
import { api } from '../services/api';

type ReferenceKind = 'departements' | 'specialites' | 'types-diplomes' | 'parcours';

const includeDeleted = ref(false);
const query = ref('');
const error = ref('');
const message = ref('');
const references = reactive<Record<ReferenceKind, ReferenceResource[]>>({
  departements: [],
  specialites: [],
  'types-diplomes': [],
  parcours: [],
});
const students = ref<PageResponse<Etudiant> | null>(null);

const sections: Array<{ kind: ReferenceKind; title: string }> = [
  { kind: 'departements', title: 'Départements' },
  { kind: 'specialites', title: 'Spécialités' },
  { kind: 'types-diplomes', title: 'Types de diplômes' },
  { kind: 'parcours', title: 'Parcours' },
];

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

async function deleteReference(kind: ReferenceKind, item: ReferenceResource): Promise<void> {
  const reason = prompt(`Motif de suppression de « ${item.label} » ?`, 'Nettoyage du référentiel');
  if (reason === null) return;
  await perform(() => api.deleteReference(kind, item.id, reason), 'Référentiel supprimé.');
}

async function deleteStudent(student: Etudiant): Promise<void> {
  const reason = prompt(`Motif de suppression de ${student.nom} ?`, 'Création erronée');
  if (reason === null) return;
  await perform(() => api.deleteStudent(student.id, reason), 'Étudiant supprimé.');
}

async function perform(action: () => Promise<void>, success: string): Promise<void> {
  error.value = '';
  message.value = '';
  try {
    await action();
    message.value = success;
    await load();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Suppression impossible';
  }
}

onMounted(load);
</script>

<template>
  <section class="references-page">
    <div class="page-header">
      <div>
        <h1>Référentiels et étudiants</h1>
        <p>Les suppressions sont logiques et refusées si la ressource est utilisée.</p>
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

    <div class="reference-grid" aria-label="Panneaux de référentiels">
      <article v-for="section in sections" :key="section.kind" class="panel reference-card">
        <div class="panel-heading">
          <h2>{{ section.title }}</h2>
          <span class="reference-count">{{ references[section.kind].length }}</span>
        </div>
        <ul class="reference-list">
          <li v-for="item in references[section.kind]" :key="item.id">
            <span :class="{ 'is-deleted': item.deleted }">
              {{ item.label }}
              <small v-if="item.deleted">Supprimé</small>
            </span>
            <button
              v-if="!item.deleted"
              type="button"
              class="text-action text-action--danger"
              @click="deleteReference(section.kind, item)"
            >
              Supprimer
            </button>
          </li>
          <li v-if="!references[section.kind].length" class="muted">Aucune donnée.</li>
        </ul>
      </article>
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

.reference-grid {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.reference-card .panel-heading h2 {
  font-size: 1.125rem;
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

.reference-list {
  display: grid;
  gap: 0;
  list-style: none;
  margin: 0;
  padding: 0;
}

.reference-list li {
  align-items: center;
  border-block-end: 1px solid var(--color-outline);
  display: flex;
  gap: 1rem;
  justify-content: space-between;
  min-block-size: 48px;
}

.reference-list li:last-child {
  border-block-end: 0;
}

.reference-list span {
  min-inline-size: 0;
}

.reference-list small,
.is-deleted small {
  color: var(--color-error);
  display: block;
  font-size: 0.7rem;
}

.is-deleted {
  color: var(--color-muted);
  text-decoration: line-through;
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

@media (max-width: 900px) {
  .reference-grid {
    grid-template-columns: 1fr;
  }
}
</style>
