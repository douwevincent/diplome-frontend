<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import type { DiplomeDetail, SignatureInfo, StatusEvent } from '@diplome/api-client';
import { saveDownload } from '@diplome/api-client';
import {
  AppIcon,
  BaseButton,
  StatusBadge,
  formatDate,
  formatDateOnly,
} from '@diplome/ui';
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
  <section v-if="diploma" class="detail-page">
    <div class="page-header detail-header">
      <div>
        <div class="page-header__eyebrow">
          <span>Diplôme</span>
          <span class="mono">{{ diploma.numero }}</span>
          <StatusBadge :status="diploma.status" />
        </div>
        <h1>{{ diploma.etudiant.nom }}</h1>
      </div>
      <div class="actions">
        <BaseButton v-if="!diploma.signed && !diploma.deletedAt" :disabled="loading" @click="sign">
          <AppIcon name="signature" :size="17" />
          Signer le diplôme
        </BaseButton>
        <BaseButton v-if="diploma.signed" :disabled="loading" @click="downloadQr">
          <AppIcon name="download" :size="17" />
          Télécharger le QR
        </BaseButton>
        <BaseButton v-if="diploma.signed" variant="secondary" @click="revealSignature">
          <AppIcon name="file" :size="17" />
          Afficher le JWS
        </BaseButton>
      </div>
    </div>

    <p v-if="error" class="error" role="alert">
      <AppIcon name="alert" :size="18" />
      <span>{{ error }}</span>
    </p>
    <p v-if="message" class="success" role="status">
      <AppIcon name="check" :size="18" />
      <span>{{ message }}</span>
    </p>

    <div class="detail-layout">
      <article class="panel" aria-labelledby="signed-info-title">
        <div class="panel-heading">
          <h2 id="signed-info-title">Informations signées</h2>
        </div>
        <dl class="detail-list">
          <div><dt>Matricule</dt><dd class="mono">{{ diploma.etudiant.matricule }}</dd></div>
          <div>
            <dt>Date et lieu de naissance</dt>
            <dd>
              {{ formatDateOnly(diploma.etudiant.dateDeNaissance) }} à
              {{ diploma.etudiant.lieuDeNaissance }}
            </dd>
          </div>
          <div><dt>Type</dt><dd>{{ diploma.typeDiplome.description }}</dd></div>
          <div>
            <dt>Département</dt>
            <dd>{{ diploma.parcours.specialite.departement.intitule }}</dd>
          </div>
          <div><dt>Spécialité</dt><dd>{{ diploma.parcours.specialite.intitule }}</dd></div>
          <div><dt>Session</dt><dd>{{ diploma.session }}</dd></div>
          <div><dt>Mention</dt><dd>{{ diploma.mention }}</dd></div>
          <div><dt>Document ID</dt><dd class="mono">{{ diploma.documentId }}</dd></div>
          <div><dt>Révision</dt><dd>{{ diploma.revision }}</dd></div>
          <div><dt>Clé</dt><dd class="mono">{{ diploma.keyId ?? 'Non signé' }}</dd></div>
          <div><dt>Date et heure de signature</dt><dd>{{ formatDate(diploma.signedAt) }}</dd></div>
        </dl>
      </article>

      <aside class="panel control-card" aria-labelledby="control-title">
        <div class="panel-heading">
          <h2 id="control-title">Contrôle du diplôme</h2>
        </div>
        <div class="qr-preview">
          <AppIcon name="qr" :size="104" :stroke-width="1.3" />
          <span class="muted">
            {{ diploma.signed ? 'Un QR signé est disponible pour ce diplôme.' : 'QR non généré avant signature.' }}
          </span>
        </div>
        <dl class="detail-list control-list">
          <div>
            <dt>Statut de signature</dt>
            <dd>{{ diploma.signed ? 'Signé' : 'En attente' }}</dd>
          </div>
          <div>
            <dt>Clé de confiance</dt>
            <dd class="mono">{{ diploma.keyId ?? '—' }}</dd>
          </div>
        </dl>

        <div v-if="signature" class="signature-box">
          <label class="field" for="signed-jws">
            <span>JWS signé</span>
            <textarea id="signed-jws" :value="signature.signedQr" readonly />
          </label>
          <BaseButton variant="secondary" @click="copySignature">
            <AppIcon name="copy" :size="17" />
            Copier le JWS
          </BaseButton>
        </div>

        <div v-if="diploma.status === 'VALID' && diploma.signed" class="stack lifecycle-actions">
          <BaseButton variant="ghost" @click="revoke">
            <AppIcon name="x" :size="17" />
            Révoquer le diplôme
          </BaseButton>
          <BaseButton variant="ghost" @click="replace">
            <AppIcon name="refresh" :size="17" />
            Remplacer le diplôme
          </BaseButton>
        </div>
        <BaseButton
          v-if="!diploma.signed && !diploma.done && !diploma.deletedAt"
          variant="danger"
          @click="deleteDraft"
        >
          <AppIcon name="trash" :size="17" />
          Supprimer le brouillon
        </BaseButton>
        <p class="server-note">
          <AppIcon name="shield" :size="17" />
          <span>
            Le jeton JWS embarque les données signées et permet une vérification hors ligne
            sans accès au serveur.
          </span>
        </p>
      </aside>
    </div>

    <article class="panel history-panel" aria-labelledby="history-title">
      <div class="panel-heading">
        <h2 id="history-title">Historique</h2>
      </div>
      <div class="table-region" role="region" aria-labelledby="history-title" tabindex="0">
        <table class="data-table">
          <caption>Historique des changements de statut du diplôme</caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Transition</th>
              <th scope="col">Motif</th>
              <th scope="col">Auteur</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="event in history" :key="`${event.changedAt}-${event.newStatus}`">
              <td data-label="Date">{{ formatDate(event.changedAt) }}</td>
              <td data-label="Transition">
                {{ event.oldStatus ?? '—' }} → {{ event.newStatus }}
              </td>
              <td data-label="Motif">{{ event.reason ?? '—' }}</td>
              <td data-label="Auteur" class="mono">{{ event.changedBy }}</td>
            </tr>
            <tr v-if="!history.length">
              <td colspan="4" class="empty">Aucun événement.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </article>
  </section>
  <div v-else class="panel empty">
    <p v-if="error" class="error">{{ error }}</p>
    <span v-else>Chargement…</span>
  </div>
</template>

<style scoped>
.detail-page {
  display: grid;
  gap: 1.5rem;
}

.detail-header {
  align-items: flex-end;
}

.control-list {
  grid-template-columns: 1fr;
}

.control-list > div {
  align-items: center;
  display: flex;
}

.control-list dd {
  text-align: end;
}

.lifecycle-actions {
  border-block-start: 1px solid var(--color-outline);
  padding-block-start: 0.75rem;
}

.history-panel {
  overflow: hidden;
  padding: 0;
}

.history-panel .panel-heading {
  margin: 0;
  padding: 1rem 1.25rem;
}

.history-panel .table-region {
  border: 0;
  border-radius: 0;
}
</style>
