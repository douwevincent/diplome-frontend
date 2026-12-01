<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import type { DiplomeDetail, SignatureInfo, StatusEvent } from '@diplome/api-client';
import { saveDownload } from '@diplome/api-client';
import { BaseButton, StatusBadge, formatDate, formatDateOnly } from '@diplome/ui';
import { api } from '../services/api';

const route = useRoute();
const id = Number(route.params.id);
const diploma = ref<DiplomeDetail | null>(null);
const history = ref<StatusEvent[]>([]);
const signature = ref<SignatureInfo | null>(null);
const error = ref('');
const message = ref('');
const loading = ref(false);

async function load(): Promise<void> {
  error.value = '';
  try {
    [diploma.value, history.value] = await Promise.all([
      api.getDiploma(id),
      api.getDiplomaHistory(id),
    ]);
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Chargement impossible';
  }
}

async function sign(): Promise<void> {
  await run(async () => {
    await api.signDiploma(id);
    message.value = 'Diplôme signé.';
  });
}

async function downloadQr(): Promise<void> {
  await run(async () => {
    saveDownload(await api.downloadQr(id));
    message.value = 'QR téléchargé.';
  });
}

async function deleteDraft(): Promise<void> {
  const reason = prompt('Motif de suppression ?', 'Saisie erronée');
  if (reason === null) return;
  await run(async () => {
    await api.deleteDiploma(id, reason);
    message.value = 'Brouillon supprimé.';
  });
}

async function revoke(): Promise<void> {
  if (!diploma.value) return;
  const reason = prompt('Motif de révocation ?');
  if (!reason) return;
  await run(async () => {
    await api.revoke(diploma.value!.documentId, reason);
    message.value = 'Diplôme révoqué.';
  });
}

async function replace(): Promise<void> {
  if (!diploma.value) return;
  const replacement = prompt('Document ID du diplôme de remplacement ?');
  if (!replacement) return;
  const reason = prompt('Motif du remplacement ?', 'Réédition du diplôme');
  if (!reason) return;
  await run(async () => {
    await api.replace(diploma.value!.documentId, replacement, reason);
    message.value = 'Diplôme marqué comme remplacé.';
  });
}

async function revealSignature(): Promise<void> {
  await run(async () => {
    signature.value = await api.getSignature(id);
  });
}

async function copySignature(): Promise<void> {
  if (!signature.value) return;
  await navigator.clipboard.writeText(signature.value.signedQr);
  message.value = 'JWS copié dans le presse-papiers.';
}

async function run(action: () => Promise<void>): Promise<void> {
  loading.value = true;
  message.value = '';
  error.value = '';
  try {
    await action();
    await load();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Opération impossible';
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section v-if="diploma">
    <div class="page-header">
      <div>
        <p class="muted">Diplôme {{ diploma.numero }}</p>
        <h1>{{ diploma.etudiant.nom }}</h1>
      </div>
      <StatusBadge :status="diploma.status ?? 'VALID'" />
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="message" class="success">{{ message }}</p>

    <div class="detail-grid">
      <article class="panel identity">
        <h2>Informations signées</h2>
        <dl>
          <dt>Matricule</dt><dd>{{ diploma.etudiant.matricule }}</dd>
          <dt>Né(e) le</dt><dd>{{ formatDateOnly(diploma.etudiant.dateDeNaissance) }}</dd>
          <dt>À</dt><dd>{{ diploma.etudiant.lieuDeNaissance }}</dd>
          <dt>Type</dt><dd>{{ diploma.typeDiplome.description }}</dd>
          <dt>Département</dt><dd>{{ diploma.parcours.departement.intitule }}</dd>
          <dt>Spécialité</dt><dd>{{ diploma.parcours.specialite.intitule }}</dd>
          <dt>Session</dt><dd>{{ diploma.session }}</dd>
          <dt>Mention</dt><dd>{{ diploma.mention }}</dd>
          <dt>Document ID</dt><dd class="mono">{{ diploma.documentId }}</dd>
          <dt>Révision</dt><dd>{{ diploma.revision }}</dd>
          <dt>Clé</dt><dd>{{ diploma.keyId ?? 'Non signé' }}</dd>
          <dt>Signé le</dt><dd>{{ formatDate(diploma.signedAt) }}</dd>
        </dl>
      </article>

      <aside class="panel actions-panel">
        <h2>Actions</h2>
        <div class="stack">
          <BaseButton v-if="!diploma.signed && !diploma.deletedAt" :disabled="loading" @click="sign">
            Signer le diplôme
          </BaseButton>
          <BaseButton v-if="diploma.signed" variant="secondary" @click="downloadQr">
            Télécharger le QR
          </BaseButton>
          <BaseButton v-if="diploma.signed" variant="ghost" @click="revealSignature">
            Afficher le JWS
          </BaseButton>
          <BaseButton v-if="diploma.status === 'VALID' && diploma.signed" variant="ghost" @click="revoke">
            Révoquer
          </BaseButton>
          <BaseButton v-if="diploma.status === 'VALID' && diploma.signed" variant="ghost" @click="replace">
            Remplacer
          </BaseButton>
          <BaseButton
            v-if="!diploma.signed && !diploma.done && !diploma.deletedAt"
            variant="danger"
            @click="deleteDraft"
          >
            Supprimer le brouillon
          </BaseButton>
        </div>

        <div v-if="signature" class="signature-box">
          <textarea readonly :value="signature.signedQr" />
          <BaseButton variant="secondary" @click="copySignature">Copier</BaseButton>
        </div>
      </aside>
    </div>

    <article class="panel history">
      <h2>Historique</h2>
      <table>
        <thead>
          <tr><th>Date</th><th>Transition</th><th>Motif</th><th>Auteur</th></tr>
        </thead>
        <tbody>
          <tr v-for="event in history" :key="`${event.changedAt}-${event.newStatus}`">
            <td>{{ formatDate(event.changedAt) }}</td>
            <td>{{ event.oldStatus ?? '—' }} → {{ event.newStatus }}</td>
            <td>{{ event.reason ?? '—' }}</td>
            <td>{{ event.changedBy }}</td>
          </tr>
          <tr v-if="!history.length"><td colspan="4" class="empty">Aucun événement.</td></tr>
        </tbody>
      </table>
    </article>
  </section>
  <div v-else class="panel empty">{{ error || 'Chargement…' }}</div>
</template>

<style scoped>
.detail-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: minmax(0, 2fr) minmax(260px, 1fr);
  margin-bottom: 1rem;
}

.identity h2,
.actions-panel h2,
.history h2 {
  margin-top: 0;
}

dl {
  display: grid;
  gap: 0.6rem 1rem;
  grid-template-columns: 150px minmax(0, 1fr);
}

dt {
  color: #667487;
  font-size: 0.85rem;
}

dd {
  font-weight: 650;
  margin: 0;
}

.mono,
textarea {
  font-family: 'DejaVu Sans Mono', ui-monospace, monospace;
}

.stack {
  display: grid;
  gap: 0.6rem;
}

.signature-box {
  display: grid;
  gap: 0.5rem;
  margin-top: 1rem;
}

textarea {
  font-size: 0.72rem;
  min-height: 160px;
  resize: vertical;
  width: 100%;
}

@media (max-width: 1000px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>
