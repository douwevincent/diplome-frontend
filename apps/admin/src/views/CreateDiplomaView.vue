<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import type { DiplomeOptions, Mention } from '@diplome/api-client';
import { AppIcon, BaseButton } from '@diplome/ui';
import { api } from '../services/api';

interface DiplomaForm {
  numeroDiplome: string;
  typeId: string;
  parcoursId: string;
  session: string;
  mention: Mention | '';
  anneeDelivrance: string;
  matricule: string;
  nom: string;
  dateDeNaissance: string;
  lieuDeNaissance: string;
}

const router = useRouter();
const options = ref<DiplomeOptions | null>(null);
const loading = ref(false);
const error = ref('');
const form = reactive<DiplomaForm>({
  numeroDiplome: '',
  typeId: '',
  parcoursId: '',
  session: '',
  mention: '',
  anneeDelivrance: new Date().toISOString().slice(0, 10),
  matricule: '',
  nom: '',
  dateDeNaissance: '',
  lieuDeNaissance: '',
});

const selectedType = computed(() =>
  options.value?.types.find((item) => item.id === Number(form.typeId)),
);
const selectedParcours = computed(() =>
  options.value?.parcours.find((item) => item.id === Number(form.parcoursId)),
);
const availableParcours = computed(
  () =>
    options.value?.parcours.filter(
      (item) => !selectedType.value || item.typeDiplome.id === selectedType.value.id,
    ) ?? [],
);

watch(
  () => form.typeId,
  () => {
    form.parcoursId = '';
  },
);

async function load(): Promise<void> {
  try {
    options.value = await api.getOptions();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Chargement des référentiels impossible';
  }
}

async function submit(): Promise<void> {
  if (
    !selectedType.value ||
    !selectedParcours.value ||
    selectedParcours.value.typeDiplome.id !== selectedType.value.id ||
    !form.mention
  ) {
    error.value = 'Sélectionnez un type de diplôme, un parcours et une mention.';
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const created = await api.createDiploma({
      id: null,
      numeroDiplome: form.numeroDiplome,
      typeDiplome: selectedType.value,
      session: form.session,
      mention: form.mention,
      anneeDelivrance: form.anneeDelivrance,
      parcours: selectedParcours.value,
      etudiant: {
        id: null,
        matricule: form.matricule,
        nom: form.nom,
        dateDeNaissance: form.dateDeNaissance,
        lieuDeNaissance: form.lieuDeNaissance,
      },
    });
    await router.push(`/diplomes/${created.id}`);
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Création impossible';
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="create-page">
    <div class="page-header">
      <div>
        <h1>Nouveau diplôme</h1>
        <p>Créez un brouillon avant signature et génération du QR.</p>
      </div>
    </div>

    <p v-if="error" class="error" role="alert">
      <AppIcon name="alert" :size="18" />
      <span>{{ error }}</span>
    </p>

    <form
      id="create-diploma-form"
      class="create-layout"
      aria-labelledby="create-diploma-title"
      @submit.prevent="submit"
    >
      <div class="create-main">
        <fieldset class="panel form-section">
          <legend id="create-diploma-title">Informations du diplôme</legend>
          <div class="form-grid">
            <label class="field form-grid__full" for="diploma-number">
              <span>Numéro du diplôme</span>
              <input
                id="diploma-number"
                v-model="form.numeroDiplome"
                name="numeroDiplome"
                autocomplete="off"
                spellcheck="false"
                placeholder="DIP-2026-001285"
                required
              />
              <span class="field-hint">Format institutionnel : DIP-AAAA-NNNNNN</span>
            </label>
            <label class="field" for="diploma-type">
              <span>Type de diplôme</span>
              <select
                id="diploma-type"
                v-model="form.typeId"
                name="typeId"
                :aria-invalid="error.startsWith('Sélectionnez')"
                required
              >
                <option value="">— Choisir un type —</option>
                <option v-for="type in options?.types" :key="type.id" :value="String(type.id)">
                  {{ type.description }}
                </option>
              </select>
            </label>
            <label class="field" for="diploma-program">
              <span>Parcours</span>
              <select
                id="diploma-program"
                v-model="form.parcoursId"
                name="parcoursId"
                :aria-invalid="error.startsWith('Sélectionnez')"
                required
              >
                <option value="">— Choisir un parcours —</option>
                <option
                  v-for="parcours in availableParcours"
                  :key="parcours.id"
                  :value="String(parcours.id)"
                >
                  {{ parcours.specialite.departement.intitule }} /
                  {{ parcours.specialite.intitule }} — {{ parcours.typeDiplome.description }}
                </option>
              </select>
            </label>
            <label class="field" for="diploma-session">
              <span>Session</span>
              <input
                id="diploma-session"
                v-model="form.session"
                name="session"
                placeholder="Septembre 2026"
                required
              />
            </label>
            <label class="field" for="diploma-mention">
              <span>Mention</span>
              <select
                id="diploma-mention"
                v-model="form.mention"
                name="mention"
                :aria-invalid="error.startsWith('Sélectionnez')"
                required
              >
                <option value="">— Choisir une mention —</option>
                <option v-for="mention in options?.mentions" :key="mention" :value="mention">
                  {{ mention }}
                </option>
              </select>
            </label>
            <label class="field" for="diploma-year">
              <span>Année de délivrance</span>
              <input
                id="diploma-year"
                v-model="form.anneeDelivrance"
                name="anneeDelivrance"
                type="date"
                required
              />
            </label>
          </div>
        </fieldset>

        <fieldset class="panel form-section">
          <legend>Titulaire</legend>
          <div class="form-grid">
            <label class="field" for="student-id">
              <span>Matricule</span>
              <input
                id="student-id"
                v-model="form.matricule"
                name="matricule"
                maxlength="7"
                autocomplete="off"
                autocapitalize="none"
                spellcheck="false"
                placeholder="MAT-2024007"
                required
              />
            </label>
            <label class="field" for="student-name">
              <span>Nom complet</span>
              <input
                id="student-name"
                v-model="form.nom"
                name="nom"
                autocomplete="name"
                required
              />
            </label>
            <label class="field" for="student-birth-date">
              <span>Date de naissance</span>
              <input
                id="student-birth-date"
                v-model="form.dateDeNaissance"
                name="dateDeNaissance"
                type="date"
                autocomplete="bday"
                required
              />
            </label>
            <label class="field" for="student-birth-place">
              <span>Lieu de naissance</span>
              <input
                id="student-birth-place"
                v-model="form.lieuDeNaissance"
                name="lieuDeNaissance"
                autocomplete="off"
                placeholder="Maroua"
                required
              />
            </label>
          </div>
        </fieldset>
      </div>

      <aside class="create-aside">
        <div class="panel recap-card">
          <h2>Récapitulatif</h2>
          <div class="recap-identity">
            <strong class="mono">{{ form.numeroDiplome || 'DIP-2026-001285' }}</strong>
            <span>{{ form.nom || 'Nom du titulaire' }}</span>
            <small>{{ form.matricule || 'Matricule' }}</small>
            <small>
              {{ selectedType?.description || 'Type de diplôme' }} ·
              {{ form.mention || 'Mention' }}
            </small>
          </div>
          <ol class="workflow-list">
            <li class="is-current"><span>1</span> Brouillon</li>
            <li><span>2</span> Signature</li>
            <li><span>3</span> QR disponible</li>
          </ol>
          <p class="server-note">
            <AppIcon name="lock" :size="17" />
            <span>Le QR code ne sera généré qu’après signature.</span>
          </p>
          <div class="stack">
            <BaseButton type="submit" :disabled="loading">
              {{ loading ? 'Création…' : 'Créer le brouillon' }}
            </BaseButton>
            <RouterLink class="cancel-link" to="/diplomes">Annuler</RouterLink>
          </div>
        </div>
      </aside>
    </form>
  </section>
</template>

<style scoped>
.create-page {
  display: grid;
  gap: 1.5rem;
}

.create-layout {
  align-items: start;
  display: grid;
  gap: 1.5rem;
  grid-template-columns: minmax(0, 2fr) minmax(19rem, 1fr);
}

.create-main {
  display: grid;
  gap: 1.5rem;
}

.form-section {
  border: 1px solid var(--color-outline);
  display: grid;
  gap: 1rem;
  margin: 0;
  min-inline-size: 0;
}

.form-section legend {
  font-family: 'Libre Franklin', ui-sans-serif, sans-serif;
  font-size: 1.125rem;
  font-weight: 600;
  padding-inline: 0.35rem;
}

.create-aside {
  position: sticky;
  inset-block-start: 1.5rem;
}

.recap-card {
  display: grid;
  gap: 1rem;
}

.recap-card h2 {
  border-block-end: 1px solid var(--color-outline);
  font-size: 1.125rem;
  margin: 0;
  padding-block-end: 0.75rem;
}

.recap-identity {
  background: var(--color-background);
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-md);
  display: grid;
  gap: 0.3rem;
  padding: 1rem;
}

.recap-identity strong {
  color: var(--color-secondary);
}

.recap-identity span {
  font-size: 1.05rem;
  font-weight: 600;
}

.recap-identity small {
  color: var(--color-muted);
  font-size: 0.75rem;
}

.workflow-list {
  display: grid;
  gap: 0.65rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.workflow-list li {
  align-items: center;
  color: var(--color-muted);
  display: flex;
  font-size: 0.875rem;
  font-weight: 600;
  gap: 0.6rem;
}

.workflow-list span {
  align-items: center;
  background: var(--color-surface-secondary);
  border-radius: 5px;
  display: inline-flex;
  font-size: 0.75rem;
  justify-content: center;
  min-block-size: 26px;
  min-inline-size: 26px;
}

.workflow-list .is-current {
  color: var(--color-text);
}

.workflow-list .is-current span {
  background: var(--color-primary);
  color: #fff;
}

.cancel-link {
  align-items: center;
  border: 1px solid var(--color-outline-strong);
  border-radius: var(--radius-md);
  display: flex;
  font-size: 0.875rem;
  font-weight: 600;
  justify-content: center;
  min-block-size: 44px;
  text-decoration: none;
}

@media (max-width: 1000px) {
  .create-layout {
    grid-template-columns: 1fr;
  }

  .create-aside {
    position: static;
  }
}
</style>
