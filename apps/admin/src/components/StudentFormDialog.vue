<script setup lang="ts">
import { computed, reactive } from 'vue';
import type { Etudiant, UpdateStudentPayload } from '@diplome/api-client';
import { AppIcon, BaseButton, BaseDialog } from '@diplome/ui';

const props = defineProps<{
  student: Etudiant;
  loading: boolean;
  error: string;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: UpdateStudentPayload];
}>();

const form = reactive({
  matricule: props.student.matricule,
  nom: props.student.nom,
  dateDeNaissance: props.student.dateDeNaissance,
  lieuDeNaissance: props.student.lieuDeNaissance,
});

const title = computed(() => `Modifier ${props.student.nom}`);

function submit(): void {
  emit('submit', {
    matricule: form.matricule.trim(),
    nom: form.nom.trim(),
    dateDeNaissance: form.dateDeNaissance,
    lieuDeNaissance: form.lieuDeNaissance.trim(),
  });
}
</script>

<template>
  <BaseDialog
    :title="title"
    description="Corrigez les informations d’identité enregistrées pour ce dossier étudiant."
    eyebrow="Dossier étudiant"
    :busy="loading"
    size="medium"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="submit">
      <div class="form-grid">
        <label class="field" for="student-edit-matricule">
          <span>Matricule</span>
          <input
            id="student-edit-matricule"
            v-model="form.matricule"
            name="matricule"
            minlength="7"
            maxlength="20"
            autocomplete="off"
            autocapitalize="none"
            spellcheck="false"
            required
          />
        </label>

        <label class="field" for="student-edit-name">
          <span>Nom complet</span>
          <input
            id="student-edit-name"
            v-model="form.nom"
            name="nom"
            autocomplete="name"
            autofocus
            required
          />
        </label>

        <label class="field" for="student-edit-birth-date">
          <span>Date de naissance</span>
          <input
            id="student-edit-birth-date"
            v-model="form.dateDeNaissance"
            name="dateDeNaissance"
            type="date"
            autocomplete="bday"
            required
          />
        </label>

        <label class="field" for="student-edit-birth-place">
          <span>Lieu de naissance</span>
          <input
            id="student-edit-birth-place"
            v-model="form.lieuDeNaissance"
            name="lieuDeNaissance"
            autocomplete="off"
            required
          />
        </label>
      </div>

      <p class="dialog-note">
        Vérifiez ces informations avant d’enregistrer. Elles sont reprises dans les diplômes
        associés à ce dossier étudiant.
      </p>

      <p v-if="error" class="error" role="alert">
        <AppIcon name="alert" :size="18" />
        <span>{{ error }}</span>
      </p>

      <div class="dialog-actions">
        <BaseButton variant="secondary" :disabled="loading" @click="emit('close')">
          Annuler
        </BaseButton>
        <BaseButton type="submit" :disabled="loading">
          <AppIcon name="check" :size="17" />
          {{ loading ? 'Enregistrement…' : 'Enregistrer les modifications' }}
        </BaseButton>
      </div>
    </form>
  </BaseDialog>
</template>
