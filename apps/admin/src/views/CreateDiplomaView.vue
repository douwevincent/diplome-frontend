<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import type { DiplomeOptions } from '@diplome/api-client';
import { BaseButton } from '@diplome/ui';
import { api } from '../services/api';

const router = useRouter();
const options = ref<DiplomeOptions | null>(null);
const loading = ref(false);
const error = ref('');
const form = reactive({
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

async function load(): Promise<void> {
  try {
    options.value = await api.getOptions();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Chargement des référentiels impossible';
  }
}

async function submit(): Promise<void> {
  const typeDiplome = options.value?.types.find((item) => item.id === Number(form.typeId));
  const parcours = options.value?.parcours.find((item) => item.id === Number(form.parcoursId));
  if (!typeDiplome || !parcours) {
    error.value = 'Sélectionnez un type de diplôme et un parcours.';
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const created = await api.createDiploma({
      id: null,
      numeroDiplome: form.numeroDiplome,
      typeDiplome,
      session: form.session,
      mention: form.mention,
      anneeDelivrance: form.anneeDelivrance,
      parcours,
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
  <section>
    <div class="page-header">
      <div>
        <h1>Nouveau diplôme</h1>
        <p class="muted">Créez un brouillon avant signature et génération du QR.</p>
      </div>
    </div>

    <form class="panel form-grid" @submit.prevent="submit">
      <label>
        Numéro du diplôme
        <input v-model="form.numeroDiplome" required />
      </label>
      <label>
        Type
        <select v-model="form.typeId" required>
          <option value="">Sélectionner</option>
          <option v-for="type in options?.types" :key="type.id" :value="String(type.id)">
            {{ type.description }}
          </option>
        </select>
      </label>
      <label>
        Parcours
        <select v-model="form.parcoursId" required>
          <option value="">Sélectionner</option>
          <option v-for="parcours in options?.parcours" :key="parcours.id" :value="String(parcours.id)">
            {{ parcours.departement.intitule }} / {{ parcours.specialite.intitule }}
          </option>
        </select>
      </label>
      <label>
        Session
        <input v-model="form.session" placeholder="Septembre 2026" required />
      </label>
      <label>
        Mention
        <input v-model="form.mention" placeholder="Très Bien" required />
      </label>
      <label>
        Année de délivrance
        <input v-model="form.anneeDelivrance" type="date" required />
      </label>
      <label>
        Matricule
        <input v-model="form.matricule" maxlength="7" required />
      </label>
      <label>
        Nom complet
        <input v-model="form.nom" required />
      </label>
      <label>
        Date de naissance
        <input v-model="form.dateDeNaissance" type="date" required />
      </label>
      <label>
        Lieu de naissance
        <input v-model="form.lieuDeNaissance" required />
      </label>

      <p v-if="error" class="error form-grid__full">{{ error }}</p>
      <div class="actions form-grid__full">
        <BaseButton type="submit" :disabled="loading">
          {{ loading ? 'Création…' : 'Créer le brouillon' }}
        </BaseButton>
        <RouterLink class="cancel" to="/diplomes">Annuler</RouterLink>
      </div>
    </form>
  </section>
</template>

<style scoped>
.cancel {
  color: #52637a;
}
</style>
