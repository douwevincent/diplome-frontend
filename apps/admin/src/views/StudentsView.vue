<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { Etudiant, PageResponse, UpdateStudentPayload } from '@diplome/api-client';
import { AppIcon, BaseButton, formatDateOnly } from '@diplome/ui';
import ConfirmActionDialog from '../components/ConfirmActionDialog.vue';
import StudentFormDialog from '../components/StudentFormDialog.vue';
import { api } from '../services/api';

const includeDeleted = ref(false);
const query = ref('');
const loading = ref(false);
const deleting = ref(false);
const error = ref('');
const message = ref('');
const deleteError = ref('');
const students = ref<PageResponse<Etudiant> | null>(null);
const selectedStudent = ref<Etudiant | null>(null);
const formLoading = ref(false);
const formError = ref('');
const pendingDelete = ref<Etudiant | null>(null);

const deleteTitle = computed(() =>
  pendingDelete.value
    ? `Supprimer le dossier de ${pendingDelete.value.nom}`
    : 'Supprimer le dossier',
);
const deleteDescription = computed(() =>
  pendingDelete.value
    ? `Cette action archive le dossier étudiant ${pendingDelete.value.matricule}.`
    : 'Cette action archive le dossier étudiant sélectionné.',
);

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    students.value = await api.listStudents(query.value, includeDeleted.value);
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Chargement des étudiants impossible';
  } finally {
    loading.value = false;
  }
}

function askDelete(student: Etudiant): void {
  pendingDelete.value = student;
  deleteError.value = '';
}

function openEdit(student: Etudiant): void {
  selectedStudent.value = student;
  formError.value = '';
}

function closeEdit(): void {
  if (formLoading.value) return;
  selectedStudent.value = null;
  formError.value = '';
}

async function saveStudent(payload: UpdateStudentPayload): Promise<void> {
  if (!selectedStudent.value) return;

  formLoading.value = true;
  formError.value = '';
  message.value = '';
  try {
    await api.updateStudent(selectedStudent.value.id, payload);
    selectedStudent.value = null;
    message.value = 'Étudiant modifié.';
    await load();
  } catch (caught) {
    formError.value = caught instanceof Error ? caught.message : 'Enregistrement impossible';
  } finally {
    formLoading.value = false;
  }
}

async function confirmDelete(reason: string): Promise<void> {
  if (!pendingDelete.value) return;

  deleting.value = true;
  deleteError.value = '';
  try {
    await api.deleteStudent(pendingDelete.value.id, reason);
    pendingDelete.value = null;
    message.value = 'Étudiant supprimé.';
    await load();
  } catch (caught) {
    deleteError.value = caught instanceof Error ? caught.message : 'Suppression impossible';
  } finally {
    deleting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="students-page">
    <div class="students-heading">
      <div>
        <h1>Étudiants</h1>
        <p>Consultation, modification et suppression logique des dossiers étudiants.</p>
      </div>
      <BaseButton variant="secondary" :disabled="loading" @click="load">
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

    <search aria-label="Rechercher un étudiant">
      <form class="student-filter-panel" @submit.prevent="load">
        <label class="field" for="student-query">
          <span>Matricule ou nom</span>
          <input
            id="student-query"
            v-model="query"
            type="search"
            placeholder="ex. MAT-2024007 ou Aïssatou Ngo Bakari"
            autocomplete="off"
            spellcheck="false"
          />
        </label>
        <label class="checkbox-field" for="include-deleted-students">
          <input id="include-deleted-students" v-model="includeDeleted" type="checkbox" />
          <span>Afficher les étudiants supprimés</span>
        </label>
        <BaseButton type="submit" variant="secondary" :disabled="loading">
          <AppIcon name="search" :size="17" />
          Rechercher
        </BaseButton>
      </form>
    </search>

    <section class="students-table-card" aria-labelledby="students-table-title">
      <h2 id="students-table-title" class="visually-hidden">Liste des étudiants</h2>
      <p v-if="loading" class="loading-state">Chargement des étudiants…</p>
      <div class="table-region students-table-region">
        <table class="data-table students-table">
          <caption>
            Dossiers étudiants de l’ENSP Maroua
          </caption>
          <thead>
            <tr>
              <th scope="col">Matricule</th>
              <th scope="col">Nom</th>
              <th scope="col">Date et lieu de naissance</th>
              <th scope="col" class="actions-heading">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="student in students?.content ?? []"
              :key="student.id"
              :class="{ 'is-deleted-row': student.deleted }"
            >
              <th scope="row" data-label="Matricule" class="student-matricule">
                {{ student.matricule }}
              </th>
              <td data-label="Nom">
                <span :class="{ 'is-deleted': student.deleted }">{{ student.nom }}</span>
                <span v-if="student.deleted" class="deleted-badge">Supprimé</span>
                <small v-if="student.deleted && student.deletionReason" class="deletion-reason">
                  Motif : {{ student.deletionReason }}
                </small>
              </td>
              <td data-label="Date et lieu de naissance">
                {{ formatDateOnly(student.dateDeNaissance) }} à {{ student.lieuDeNaissance }}
              </td>
              <td data-label="Actions">
                <div class="row-actions student-actions">
                  <button
                    v-if="!student.deleted"
                    type="button"
                    class="row-action row-action--icon"
                    aria-label="Modifier"
                    title="Modifier"
                    @click="openEdit(student)"
                  >
                    <AppIcon name="edit" :size="14" />
                  </button>
                  <button
                    v-if="!student.deleted"
                    type="button"
                    class="row-action row-action--danger row-action--icon"
                    aria-label="Supprimer"
                    title="Supprimer"
                    @click="askDelete(student)"
                  >
                    <AppIcon name="trash" :size="14" />
                  </button>
                  <span v-else class="muted">Archivé</span>
                </div>
              </td>
            </tr>
            <tr v-if="!loading && !students?.content.length">
              <td colspan="4" class="empty">
                {{
                  query
                    ? 'Aucun étudiant trouvé pour cette recherche.'
                    : 'Aucun étudiant enregistré.'
                }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <footer class="students-table-footer">
        <span>{{ students?.totalElements ?? 0 }} dossier(s) étudiant(s)</span>
        <span>
          {{ includeDeleted ? 'Dossiers supprimés inclus' : 'Dossiers actifs uniquement' }}
        </span>
      </footer>
    </section>

    <StudentFormDialog
      v-if="selectedStudent"
      :student="selectedStudent"
      :loading="formLoading"
      :error="formError"
      @close="closeEdit"
      @submit="saveStudent"
    />

    <ConfirmActionDialog
      v-if="pendingDelete"
      :title="deleteTitle"
      :description="deleteDescription"
      confirm-label="Supprimer le dossier"
      confirm-icon="trash"
      confirm-variant="danger"
      show-reason
      reason-required
      reason-label="Motif de suppression"
      reason-placeholder="ex. Dossier créé en double"
      note="Cette opération est journalisée. Un motif administratif est obligatoire."
      :error="deleteError"
      :loading="deleting"
      @close="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </section>
</template>

<style scoped>
.students-page {
  display: grid;
  gap: 1.5rem;
}

.students-heading {
  align-items: center;
  display: flex;
  gap: 1rem;
  justify-content: space-between;
}

.students-heading h1 {
  font-size: clamp(1.65rem, 3vw, 2.125rem);
  letter-spacing: -0.02em;
  line-height: 1.18;
  margin-block-end: 0.25rem;
}

.students-heading p {
  color: var(--color-muted);
  margin: 0;
}

.student-filter-panel {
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

.student-filter-panel .field {
  flex: 1 1 20rem;
}

.student-filter-panel > :last-child {
  margin-inline-start: auto;
}

.students-table-card {
  background: var(--color-surface);
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.students-table-region {
  border: 0;
  border-radius: 0;
}

.students-table th,
.students-table td {
  padding: 0.9rem 1rem;
}

.student-matricule {
  color: var(--color-primary);
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 0.75rem;
  white-space: nowrap;
}

.actions-heading {
  text-align: end !important;
}

.student-actions {
  flex-wrap: nowrap;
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

.students-table-footer {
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

@media (max-width: 700px) {
  .students-heading {
    align-items: stretch;
    display: grid;
  }

  .students-heading :deep(.base-button),
  .student-filter-panel > :last-child {
    inline-size: 100%;
  }

  .student-filter-panel {
    align-items: stretch;
    display: grid;
  }

  .student-filter-panel > :last-child {
    margin-inline-start: 0;
  }
}
</style>
