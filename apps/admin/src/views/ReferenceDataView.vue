<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import type { Etudiant, PageResponse, ReferenceResource } from '@diplome/api-client';
import { BaseButton } from '@diplome/ui';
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
  <section>
    <div class="page-header">
      <div>
        <h1>Référentiels et étudiants</h1>
        <p class="muted">Les suppressions sont logiques et refusées si la ressource est utilisée.</p>
      </div>
      <BaseButton variant="secondary" @click="load">Actualiser</BaseButton>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="message" class="success">{{ message }}</p>

    <form class="panel toolbar" @submit.prevent="load">
      <input v-model="query" placeholder="Matricule ou nom de l’étudiant" />
      <label class="checkbox">
        <input v-model="includeDeleted" type="checkbox" @change="load" />
        Inclure les éléments supprimés
      </label>
      <BaseButton type="submit">Rechercher</BaseButton>
    </form>

    <div class="reference-grid">
      <article v-for="section in sections" :key="section.kind" class="panel">
        <h2>{{ section.title }}</h2>
        <ul>
          <li v-for="item in references[section.kind]" :key="item.id">
            <span :class="{ deleted: item.deleted }">{{ item.label }}</span>
            <button v-if="!item.deleted" @click="deleteReference(section.kind, item)">
              Supprimer
            </button>
          </li>
          <li v-if="!references[section.kind].length" class="muted">Aucune donnée.</li>
        </ul>
      </article>
    </div>

    <article class="panel students">
      <h2>Étudiants</h2>
      <table>
        <thead><tr><th>Matricule</th><th>Nom</th><th>Naissance</th><th /></tr></thead>
        <tbody>
          <tr v-for="student in students?.content ?? []" :key="student.id">
            <td>{{ student.matricule }}</td>
            <td :class="{ deleted: student.deleted }">{{ student.nom }}</td>
            <td>{{ student.dateDeNaissance }} · {{ student.lieuDeNaissance }}</td>
            <td>
              <button v-if="!student.deleted" class="danger" @click="deleteStudent(student)">
                Supprimer
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </article>
  </section>
</template>

<style scoped>
.checkbox {
  align-items: center;
  display: flex;
  font-size: 0.85rem;
  gap: 0.4rem;
}

.reference-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-bottom: 1rem;
}

.reference-grid h2,
.students h2 {
  margin-top: 0;
}

ul {
  display: grid;
  gap: 0.4rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

li {
  align-items: center;
  border-bottom: 1px solid #e6ebf1;
  display: flex;
  gap: 0.5rem;
  justify-content: space-between;
  padding: 0.5rem 0;
}

button {
  background: none;
  border: 0;
  color: #a32832;
  cursor: pointer;
}

.deleted {
  opacity: 0.55;
  text-decoration: line-through;
}

@media (max-width: 900px) {
  .reference-grid {
    grid-template-columns: 1fr;
  }
}
</style>
