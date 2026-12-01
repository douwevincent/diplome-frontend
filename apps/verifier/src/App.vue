<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import type { BrowserQRCodeReader, IScannerControls } from '@zxing/browser';
import { verifyOfflineDocument, type VerificationReport } from '@diplome/verification-core';
import { BaseButton, StatusBadge, formatDate } from '@diplome/ui';
import { loadStoredFile, saveStoredFile } from './storage';

let reader: BrowserQRCodeReader | null = null;
const video = ref<HTMLVideoElement | null>(null);
const controls = ref<IScannerControls | null>(null);
const scanning = ref(false);
const verifying = ref(false);
const error = ref('');
const report = ref<VerificationReport | null>(null);
const files = reactive({
  rootPublicKey: { name: '', text: '' },
  trustBundle: { name: '', text: '' },
  snapshot: { name: '', text: '' },
});
const documentJws = ref('');
const installedVersion = ref(Number(localStorage.getItem('diplome.registry.version') ?? 0));

const ready = computed(
  () =>
    Boolean(files.rootPublicKey.text) &&
    Boolean(files.trustBundle.text) &&
    Boolean(files.snapshot.text),
);

async function loadFile(
  key: 'rootPublicKey' | 'trustBundle' | 'snapshot',
  event: Event,
): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const text = (await file.text()).trim();
  files[key] = { name: file.name, text };
  await saveStoredFile(key, {
    name: file.name,
    text,
    updatedAt: new Date().toISOString(),
  });
  input.value = '';
  report.value = null;
}

async function startScanner(): Promise<void> {
  error.value = '';
  report.value = null;
  scanning.value = true;
  try {
    const { BrowserQRCodeReader } = await import('@zxing/browser');
    reader = new BrowserQRCodeReader();
    controls.value = await reader.decodeFromVideoDevice(undefined, video.value!, (result, _error, scanControls) => {
      if (result) {
        documentJws.value = result.getText();
        scanControls.stop();
        controls.value = null;
        scanning.value = false;
      }
    });
  } catch (caught) {
    scanning.value = false;
    error.value =
      caught instanceof Error
        ? `Caméra indisponible : ${caught.message}`
        : 'Caméra indisponible.';
  }
}

function stopScanner(): void {
  controls.value?.stop();
  controls.value = null;
  scanning.value = false;
}

async function verify(): Promise<void> {
  if (!ready.value || !documentJws.value.trim()) {
    error.value = 'Importez les fichiers de confiance et scannez ou collez un QR.';
    return;
  }
  verifying.value = true;
  error.value = '';
  try {
    report.value = await verifyOfflineDocument({
      documentJws: documentJws.value.trim(),
      snapshotJws: files.snapshot.text,
      trustBundleJws: files.trustBundle.text,
      rootPublicKeyPem: files.rootPublicKey.text,
      installedRegistryVersion: installedVersion.value,
      maximumSnapshotAgeDays: Number(
        import.meta.env.VITE_VERIFIER_SNAPSHOT_MAX_AGE_DAYS ?? 90,
      ),
    });
    if (
      report.value.result === 'VALID' ||
      report.value.result === 'REVOKED' ||
      report.value.result === 'REPLACED'
    ) {
      installedVersion.value = report.value.registryVersion ?? installedVersion.value;
      localStorage.setItem('diplome.registry.version', String(installedVersion.value));
    }
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Vérification impossible';
  } finally {
    verifying.value = false;
  }
}

onMounted(async () => {
  for (const key of ['rootPublicKey', 'trustBundle', 'snapshot'] as const) {
    const stored = await loadStoredFile(key);
    if (stored) files[key] = { name: stored.name, text: stored.text };
  }
});

onBeforeUnmount(stopScanner);
</script>

<template>
  <div class="verifier-shell">
    <header class="hero">
      <div class="hero__mark">ENSP</div>
      <div>
        <p>École Nationale Supérieure Polytechnique de Maroua</p>
        <h1>Vérification d’un diplôme</h1>
        <span>Fonctionne hors ligne après import des fichiers de confiance.</span>
      </div>
    </header>

    <main>
      <section class="panel scanner-panel">
        <div class="page-header">
          <div>
            <h2>1. Scanner le QR code</h2>
            <p class="muted">Autorisez la caméra ou collez directement le JWS.</p>
          </div>
          <BaseButton v-if="!scanning" :disabled="!ready" @click="startScanner">
            Ouvrir la caméra
          </BaseButton>
          <BaseButton v-else variant="danger" @click="stopScanner">Arrêter</BaseButton>
        </div>

        <video ref="video" class="camera" :class="{ visible: scanning }" muted playsinline />
        <textarea
          v-model="documentJws"
          placeholder="Contenu JWS du QR code"
          class="jws-input"
        />
      </section>

      <section class="panel">
        <h2>2. Fichiers de confiance</h2>
        <div class="trust-grid">
          <label>
            Clé publique racine
            <input type="file" accept=".pem,.crt,.cer" @change="loadFile('rootPublicKey', $event)" />
            <small>{{ files.rootPublicKey.name || 'Non importée' }}</small>
          </label>
          <label>
            Bundle de confiance JWS
            <input type="file" accept=".jws,.txt" @change="loadFile('trustBundle', $event)" />
            <small>{{ files.trustBundle.name || 'Non importé' }}</small>
          </label>
          <label>
            Instantané du registre JWS
            <input type="file" accept=".jws,.txt" @change="loadFile('snapshot', $event)" />
            <small>{{ files.snapshot.name || 'Non importé' }}</small>
          </label>
        </div>
      </section>

      <div class="verify-action">
        <BaseButton :disabled="verifying || !ready" @click="verify">
          {{ verifying ? 'Vérification…' : '3. Vérifier le diplôme' }}
        </BaseButton>
      </div>

      <p v-if="error" class="error">{{ error }}</p>

      <section v-if="report" class="result" :data-result="report.result">
        <div class="result__header">
          <StatusBadge :status="report.result" />
          <h2>{{ report.message }}</h2>
          <small>Vérifié le {{ formatDate(report.verifiedAt) }}</small>
        </div>
        <dl v-if="report.claims">
          <dt>Numéro</dt><dd>{{ report.claims.numero }}</dd>
          <dt>Matricule</dt><dd>{{ report.claims.matricule }}</dd>
          <dt>Nom</dt><dd>{{ report.claims.nom }}</dd>
          <dt>Type</dt><dd>{{ report.claims.typeDiplome }}</dd>
          <dt>Mention</dt><dd>{{ report.claims.mention }}</dd>
          <dt>Département</dt><dd>{{ report.claims.departement }}</dd>
          <dt>Spécialité</dt><dd>{{ report.claims.specialite }}</dd>
          <dt>Version registre</dt><dd>{{ report.registryVersion ?? '—' }}</dd>
        </dl>
        <p class="compare-warning">
          Comparez ces informations avec le document imprimé et vérifiez les
          dispositifs physiques de sécurité.
        </p>
      </section>
    </main>
  </div>
</template>
