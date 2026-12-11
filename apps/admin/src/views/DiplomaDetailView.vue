<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { DiplomeDetail, SignatureInfo, StatusEvent } from '@diplome/api-client';
import { saveDownload } from '@diplome/api-client';
import {
  AppIcon,
  BaseButton,
  BaseDialog,
  LoadingIndicator,
  StatusBadge,
  formatDate,
  formatDateOnly,
  type AppIconName,
} from '@diplome/ui';
import ConfirmActionDialog from '../components/ConfirmActionDialog.vue';
import DiplomaFormDialog from '../components/DiplomaFormDialog.vue';
import { api } from '../services/api';

const route = useRoute();
const router = useRouter();
const id = Number(route.params.id);
const diploma = ref<DiplomeDetail | null>(null);
const history = ref<StatusEvent[]>([]);
const signature = ref<SignatureInfo | null>(null);
const error = ref('');
const message = ref('');
const loading = ref(false);
const qrDownloading = ref(false);
const editing = ref(false);
const pendingAction = ref<'sign' | 'delete' | 'revoke' | 'replace' | null>(null);
const actionLoading = ref(false);
const actionError = ref('');
const replaceDocumentId = ref('');
const replaceReason = ref('Réédition du diplôme');

const actionTitle = computed(() => {
  if (pendingAction.value === 'sign') return 'Signer ce diplôme';
  if (pendingAction.value === 'delete') return 'Supprimer ce brouillon';
  if (pendingAction.value === 'revoke') return 'Révoquer ce diplôme';
  return '';
});

const actionDescription = computed(() => {
  if (pendingAction.value === 'sign') {
    return 'La signature rend le diplôme vérifiable et génère son QR code. Cette action ne peut pas être annulée directement.';
  }
  if (pendingAction.value === 'delete') {
    return 'Le brouillon sera archivé et retiré des listes courantes.';
  }
  if (pendingAction.value === 'revoke') {
    return 'Le diplôme restera consultable mais sera signalé comme révoqué lors des vérifications hors ligne.';
  }
  return '';
});

const actionConfirmLabel = computed(() => {
  if (pendingAction.value === 'sign') return 'Signer le diplôme';
  if (pendingAction.value === 'delete') return 'Supprimer le brouillon';
  if (pendingAction.value === 'revoke') return 'Révoquer le diplôme';
  return 'Confirmer';
});

const actionConfirmIcon = computed<AppIconName>(() => {
  if (pendingAction.value === 'sign') return 'signature';
  if (pendingAction.value === 'revoke') return 'x';
  return 'trash';
});

const actionRequiresReason = computed(
  () => pendingAction.value === 'delete' || pendingAction.value === 'revoke',
);
const actionIsDanger = computed(
  () => pendingAction.value === 'delete' || pendingAction.value === 'revoke',
);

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

async function downloadQr(): Promise<void> {
  if (qrDownloading.value) return;
  qrDownloading.value = true;
  message.value = '';
  error.value = '';
  try {
    saveDownload(await api.downloadQr(id));
    message.value = 'QR téléchargé.';
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Téléchargement impossible';
  } finally {
    qrDownloading.value = false;
  }
}

function openAction(action: 'sign' | 'delete' | 'revoke'): void {
  actionError.value = '';
  pendingAction.value = action;
}

function openReplace(): void {
  actionError.value = '';
  replaceDocumentId.value = '';
  replaceReason.value = 'Réédition du diplôme';
  pendingAction.value = 'replace';
}

function closeAction(): void {
  if (actionLoading.value) return;
  pendingAction.value = null;
  actionError.value = '';
}

async function confirmAction(reason: string): Promise<void> {
  if (!pendingAction.value || !diploma.value) return;
  const action = pendingAction.value;
  actionLoading.value = true;
  actionError.value = '';
  message.value = '';
  error.value = '';

  try {
    if (action === 'sign') {
      await api.signDiploma(id);
      message.value = 'Diplôme signé.';
    } else if (action === 'delete') {
      await api.deleteDiploma(id, reason);
      message.value = 'Brouillon supprimé.';
    } else if (action === 'revoke') {
      await api.revoke(diploma.value.documentId, reason);
      message.value = 'Diplôme révoqué.';
    }

    pendingAction.value = null;
    if (action === 'delete') await router.push('/diplomes');
    else await load();
  } catch (caught) {
    actionError.value = caught instanceof Error ? caught.message : 'Opération impossible';
  } finally {
    actionLoading.value = false;
  }
}

async function confirmReplace(): Promise<void> {
  if (!diploma.value) return;
  const replacement = replaceDocumentId.value.trim();
  const reason = replaceReason.value.trim();
  if (!replacement || !reason) {
    actionError.value =
      'Renseignez le document de remplacement et le motif du remplacement.';
    return;
  }

  actionLoading.value = true;
  actionError.value = '';
  message.value = '';
  error.value = '';
  try {
    await api.replace(diploma.value.documentId, replacement, reason);
    pendingAction.value = null;
    message.value = 'Diplôme marqué comme remplacé.';
    await load();
  } catch (caught) {
    actionError.value = caught instanceof Error ? caught.message : 'Remplacement impossible';
  } finally {
    actionLoading.value = false;
  }
}

async function handleDiplomaUpdated(): Promise<void> {
  editing.value = false;
  message.value = 'Diplôme modifié.';
  await load();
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
        <BaseButton
          v-if="!diploma.signed && !diploma.deletedAt"
          variant="secondary"
          :disabled="loading"
          @click="editing = true"
        >
          <AppIcon name="edit" :size="17" />
          Modifier
        </BaseButton>
        <BaseButton
          v-if="!diploma.signed && !diploma.deletedAt"
          :disabled="loading"
          @click="openAction('sign')"
        >
          <AppIcon name="signature" :size="17" />
          Signer le diplôme
        </BaseButton>
        <BaseButton
          v-if="diploma.signed"
          :disabled="loading || qrDownloading"
          @click="downloadQr"
        >
          <AppIcon name="download" :size="17" />
          {{ qrDownloading ? 'Génération en cours…' : 'Télécharger le QR' }}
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
    <LoadingIndicator
      v-if="qrDownloading"
      label="Préparation du QR code en cours…"
      description="Le fichier sera téléchargé automatiquement dès qu’il sera prêt."
    />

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
          <BaseButton variant="ghost" @click="openAction('revoke')">
            <AppIcon name="x" :size="17" />
            Révoquer le diplôme
          </BaseButton>
          <BaseButton variant="ghost" @click="openReplace">
            <AppIcon name="refresh" :size="17" />
            Remplacer le diplôme
          </BaseButton>
        </div>
        <BaseButton
          v-if="!diploma.signed && !diploma.done && !diploma.deletedAt"
          variant="danger"
          @click="openAction('delete')"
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

  <DiplomaFormDialog
    v-if="editing && diploma"
    :diploma="diploma"
    @close="editing = false"
    @saved="handleDiplomaUpdated"
  />

  <ConfirmActionDialog
    v-if="pendingAction && pendingAction !== 'replace'"
    :title="actionTitle"
    :description="actionDescription"
    :confirm-label="actionConfirmLabel"
    :confirm-icon="actionConfirmIcon"
    :confirm-variant="actionIsDanger ? 'danger' : 'primary'"
    :show-reason="actionRequiresReason"
    :reason-required="actionRequiresReason"
    :reason-label="pendingAction === 'revoke' ? 'Motif de révocation' : 'Motif de suppression'"
    :reason-placeholder="
      pendingAction === 'revoke'
        ? 'ex. Erreur de délivrance ou décision administrative'
        : 'ex. Saisie administrative erronée'
    "
    :note="
      actionRequiresReason
        ? 'Cette opération est journalisée. Un motif administratif est obligatoire.'
        : ''
    "
    :error="actionError"
    :loading="actionLoading"
    @close="closeAction"
    @confirm="confirmAction"
  />

  <BaseDialog
    v-if="pendingAction === 'replace'"
    title="Remplacer ce diplôme"
    description="Le document actuel sera marqué comme remplacé et restera consultable dans l’historique."
    eyebrow="Cycle de vie du diplôme"
    :busy="actionLoading"
    size="small"
    @close="closeAction"
  >
    <form class="dialog-form" @submit.prevent="confirmReplace">
      <label class="field" for="replacement-document-id">
        <span>Document ID du diplôme de remplacement</span>
        <input
          id="replacement-document-id"
          v-model="replaceDocumentId"
          class="mono"
          autocomplete="off"
          spellcheck="false"
          required
          autofocus
        />
      </label>
      <label class="field" for="replacement-reason">
        <span>Motif du remplacement</span>
        <textarea
          id="replacement-reason"
          v-model="replaceReason"
          maxlength="255"
          required
        />
      </label>
      <p v-if="actionError" class="error" role="alert">{{ actionError }}</p>
      <div class="dialog-actions">
        <BaseButton variant="secondary" :disabled="actionLoading" @click="closeAction">
          Annuler
        </BaseButton>
        <BaseButton type="submit" :disabled="actionLoading">
          <AppIcon name="refresh" :size="17" />
          {{ actionLoading ? 'Remplacement…' : 'Remplacer le diplôme' }}
        </BaseButton>
      </div>
    </form>
  </BaseDialog>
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
