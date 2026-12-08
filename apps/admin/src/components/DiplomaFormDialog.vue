<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import type {
  CreateDiplomaPayload,
  DiplomeDetail,
  DiplomeOptions,
  Mention,
} from '@diplome/api-client';
import { AppIcon, BaseButton, BaseDialog } from '@diplome/ui';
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

const props = defineProps<{
  diploma?: DiplomeDetail | null;
}>();

const emit = defineEmits<{
  close: [];
  saved: [diploma: DiplomeDetail];
}>();

const options = ref<DiplomeOptions | null>(null);
const loadingOptions = ref(false);
const saving = ref(false);
const error = ref('');
const editing = computed(() => Boolean(props.diploma));
const title = computed(() => (editing.value ? 'Modifier le diplôme' : 'Nouveau diplôme'));
const description = computed(() =>
  editing.value
    ? 'Corrigez les informations du brouillon avant sa signature.'
    : 'Créez un brouillon avant signature et génération du QR.',
);

const form = reactive<DiplomaForm>({
  numeroDiplome: props.diploma?.numero ?? '',
  typeId: props.diploma ? String(props.diploma.typeDiplome.id) : '',
  parcoursId: props.diploma ? String(props.diploma.parcours.id) : '',
  session: props.diploma?.session ?? '',
  mention: props.diploma?.mention ?? '',
  anneeDelivrance: props.diploma?.anneeDelivrance ?? new Date().toISOString().slice(0, 10),
  matricule: props.diploma?.etudiant.matricule ?? '',
  nom: props.diploma?.etudiant.nom ?? '',
  dateDeNaissance: props.diploma?.etudiant.dateDeNaissance ?? '',
  lieuDeNaissance: props.diploma?.etudiant.lieuDeNaissance ?? '',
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

async function loadOptions(): Promise<void> {
  loadingOptions.value = true;
  error.value = '';
  try {
    options.value = await api.getOptions();
  } catch (caught) {
    error.value =
      caught instanceof Error ? caught.message : 'Chargement des référentiels impossible';
  } finally {
    loadingOptions.value = false;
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

  const payload: CreateDiplomaPayload = {
    id: null,
    numeroDiplome: form.numeroDiplome.trim(),
    typeDiplome: selectedType.value,
    session: form.session.trim(),
    mention: form.mention,
    anneeDelivrance: form.anneeDelivrance,
    parcours: selectedParcours.value,
    etudiant: {
      id: null,
      matricule: form.matricule.trim(),
      nom: form.nom.trim(),
      dateDeNaissance: form.dateDeNaissance,
      lieuDeNaissance: form.lieuDeNaissance.trim(),
    },
  };

  saving.value = true;
  error.value = '';
  try {
    const diploma = props.diploma
      ? await api.updateDiploma(props.diploma.id, {
          ...payload,
          id: props.diploma.id,
        })
      : await api.createDiploma(payload);
    emit('saved', diploma);
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Enregistrement impossible';
  } finally {
    saving.value = false;
  }
}

onMounted(loadOptions);
</script>

<template>
  <BaseDialog
    :title="title"
    :description="description"
    eyebrow="Diplôme"
    :busy="saving"
    size="wide"
    @close="emit('close')"
  >
    <p v-if="error" class="error" role="alert">
      <AppIcon name="alert" :size="18" />
      <span>{{ error }}</span>
    </p>
    <p v-if="loadingOptions" class="loading-state">Chargement des référentiels…</p>

    <form class="diploma-dialog-form" @submit.prevent="submit">
      <div class="diploma-dialog-layout">
        <div class="diploma-dialog-main">
          <fieldset class="form-section">
            <legend>Informations du diplôme</legend>
            <div class="form-grid">
              <label class="field form-grid__full" for="dialog-diploma-number">
                <span>Numéro du diplôme</span>
                <input
                  id="dialog-diploma-number"
                  v-model="form.numeroDiplome"
                  name="numeroDiplome"
                  autocomplete="off"
                  spellcheck="false"
                  placeholder="DIP-2026-001285"
                  required
                  autofocus
                />
                <span class="field-hint">Format institutionnel : DIP-AAAA-NNNNNN</span>
              </label>
              <label class="field" for="dialog-diploma-type">
                <span>Type de diplôme</span>
                <select
                  id="dialog-diploma-type"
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
              <label class="field" for="dialog-diploma-program">
                <span>Parcours</span>
                <select
                  id="dialog-diploma-program"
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
              <label class="field" for="dialog-diploma-session">
                <span>Session</span>
                <input
                  id="dialog-diploma-session"
                  v-model="form.session"
                  name="session"
                  placeholder="Septembre 2026"
                  required
                />
              </label>
              <label class="field" for="dialog-diploma-mention">
                <span>Mention</span>
                <select
                  id="dialog-diploma-mention"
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
              <label class="field" for="dialog-diploma-year">
                <span>Année de délivrance</span>
                <input
                  id="dialog-diploma-year"
                  v-model="form.anneeDelivrance"
                  name="anneeDelivrance"
                  type="date"
                  required
                />
              </label>
            </div>
          </fieldset>

          <fieldset class="form-section">
            <legend>Titulaire</legend>
            <div class="form-grid">
              <label class="field" for="dialog-student-id">
                <span>Matricule</span>
                <input
                  id="dialog-student-id"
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
              <label class="field" for="dialog-student-name">
                <span>Nom complet</span>
                <input
                  id="dialog-student-name"
                  v-model="form.nom"
                  name="nom"
                  autocomplete="name"
                  required
                />
              </label>
              <label class="field" for="dialog-student-birth-date">
                <span>Date de naissance</span>
                <input
                  id="dialog-student-birth-date"
                  v-model="form.dateDeNaissance"
                  name="dateDeNaissance"
                  type="date"
                  autocomplete="bday"
                  required
                />
              </label>
              <label class="field" for="dialog-student-birth-place">
                <span>Lieu de naissance</span>
                <input
                  id="dialog-student-birth-place"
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

        <aside class="recap-card" aria-label="Récapitulatif du diplôme">
          <span class="recap-label">Récapitulatif</span>
          <strong class="mono">{{ form.numeroDiplome || 'DIP-2026-001285' }}</strong>
          <span class="recap-name">{{ form.nom || 'Nom du titulaire' }}</span>
          <small>{{ form.matricule || 'Matricule' }}</small>
          <small>
            {{ selectedType?.description || 'Type de diplôme' }} ·
            {{ form.mention || 'Mention' }}
          </small>
          <p class="server-note">
            <AppIcon name="lock" :size="17" />
            <span>Le QR code ne sera généré qu’après signature.</span>
          </p>
        </aside>
      </div>

      <div class="dialog-actions">
        <BaseButton variant="secondary" :disabled="saving" @click="emit('close')">
          Annuler
        </BaseButton>
        <BaseButton type="submit" :disabled="saving || loadingOptions">
          <AppIcon :name="editing ? 'check' : 'plus'" :size="17" />
          {{
            saving
              ? 'Enregistrement…'
              : editing
                ? 'Enregistrer les modifications'
                : 'Créer le brouillon'
          }}
        </BaseButton>
      </div>
    </form>
  </BaseDialog>
</template>

<style scoped>
.diploma-dialog-form {
  display: grid;
  gap: 1rem;
}

.diploma-dialog-layout {
  align-items: start;
  display: grid;
  gap: 1rem;
  grid-template-columns: minmax(0, 1.7fr) minmax(16rem, 0.8fr);
}

.diploma-dialog-main {
  display: grid;
  gap: 1rem;
}

.form-section {
  background: var(--color-surface);
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-lg);
  display: grid;
  gap: 1rem;
  margin: 0;
  min-inline-size: 0;
  padding: 1.15rem;
}

.form-section legend {
  font-family: 'Libre Franklin', ui-sans-serif, sans-serif;
  font-size: 1rem;
  font-weight: 600;
  padding-inline: 0.35rem;
}

.recap-card {
  background: var(--color-surface-secondary);
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-lg);
  display: grid;
  gap: 0.35rem;
  padding: 1rem;
}

.recap-label {
  color: var(--color-muted);
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.recap-card strong {
  color: var(--color-secondary);
  margin-block-start: 0.25rem;
}

.recap-name {
  font-size: 1rem;
  font-weight: 600;
}

.recap-card small {
  color: var(--color-muted);
  font-size: 0.75rem;
}

.recap-card .server-note {
  margin-block-start: 0.75rem;
}

.loading-state {
  color: var(--color-muted);
  margin: 0;
}

@media (max-width: 900px) {
  .diploma-dialog-layout {
    grid-template-columns: 1fr;
  }

  .recap-card {
    order: -1;
  }
}

@media (max-width: 700px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
