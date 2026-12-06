<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import type { BrowserQRCodeReader, IScannerControls } from '@zxing/browser';
import {
  verifyOfflineDocument,
  type DocumentClaims,
  type VerificationReport,
} from '@diplome/verification-core';
import {
  AppIcon,
  BaseButton,
  StatusBadge,
  formatDate,
  type AppIconName,
} from '@diplome/ui';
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

const resultTitle = computed(() => {
  const titles: Record<string, string> = {
    VALID: 'Diplôme valide',
    REVOKED: 'Diplôme révoqué',
    REPLACED: 'Diplôme remplacé',
    INVALID_SIGNATURE: 'Signature invalide',
    UNKNOWN_KEY: 'Clé de signature inconnue',
    STALE_REGISTRY: 'Registre trop ancien',
    REGISTRY_MISMATCH: 'Données du registre incohérentes',
    NOT_FOUND: 'Diplôme introuvable',
    UNSUPPORTED_VERSION: 'Version non prise en charge',
  };
  return report.value ? titles[report.value.result] ?? report.value.message : '';
});

const resultIcon = computed<AppIconName>(() => {
  if (report.value?.result === 'VALID') return 'check';
  if (
    report.value?.result === 'REVOKED' ||
    report.value?.result === 'INVALID_SIGNATURE' ||
    report.value?.result === 'REGISTRY_MISMATCH'
  ) {
    return 'x';
  }
  return 'alert';
});

function claim(key: keyof DocumentClaims): string {
  const value = report.value?.claims?.[key];
  return value === undefined || value === null || value === '' ? '—' : String(value);
}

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
    controls.value = await reader.decodeFromVideoDevice(
      undefined,
      video.value!,
      (result, _error, scanControls) => {
        if (result) {
          documentJws.value = result.getText();
          scanControls.stop();
          controls.value = null;
          scanning.value = false;
        }
      },
    );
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
    <header class="verifier-hero">
      <div class="hero-inner">
        <div class="verifier-brand">
          <img src="/ensp-logo.png" alt="Logo de l’ENSP Maroua" width="44" height="44" />
          <span>École Nationale Supérieure Polytechnique de Maroua</span>
        </div>
        <span class="offline-status">
          <AppIcon name="offline" :size="16" />
          Mode hors ligne actif
        </span>
      </div>
      <div class="hero-copy">
        <h1>Vérification d’un diplôme</h1>
        <p>Fonctionne hors ligne après import des fichiers de confiance.</p>
      </div>
      <div class="privacy-note">
        <AppIcon name="shield" :size="17" />
        <span>Aucune donnée n’est envoyée à un serveur.</span>
      </div>
    </header>

    <main class="verifier-content">
      <section class="panel step-panel" aria-labelledby="scan-title">
        <div class="step-heading">
          <span class="step-number" aria-hidden="true">1</span>
          <div>
            <h2 id="scan-title">Scanner le QR code</h2>
            <p>Autorisez la caméra ou collez directement le JWS.</p>
          </div>
          <BaseButton v-if="!scanning" :disabled="!ready" @click="startScanner">
            <AppIcon name="camera" :size="18" />
            Ouvrir la caméra
          </BaseButton>
          <BaseButton v-else variant="danger" @click="stopScanner">
            <AppIcon name="close" :size="18" />
            Arrêter
          </BaseButton>
        </div>

        <div class="scanner-layout">
          <div class="camera-frame">
            <video
              ref="video"
              class="camera"
              :class="{ visible: scanning }"
              muted
              playsinline
              aria-label="Flux de la caméra pour scanner le QR code"
            />
            <div v-if="!scanning" class="camera-placeholder">
              <AppIcon name="qr" :size="70" :stroke-width="1.35" />
              <span>Cadre de lecture optique du QR code</span>
            </div>
          </div>
          <label class="field" for="document-jws">
            <span>Contenu JWS du QR code</span>
            <textarea
              id="document-jws"
              v-model="documentJws"
              name="documentJws"
              class="jws-input"
              placeholder="Collez ici la chaîne signée extraite d’un lecteur externe."
              spellcheck="false"
            />
            <span class="field-hint">
              Le contenu reste sur cet appareil pendant toute la vérification.
            </span>
          </label>
        </div>

        <p v-if="scanning && !ready" class="notice">
          <AppIcon name="alert" :size="18" />
          <span>Importez d’abord les trois fichiers de confiance.</span>
        </p>
      </section>

      <section class="panel step-panel" aria-labelledby="trust-title">
        <div class="step-heading">
          <span class="step-number" aria-hidden="true">2</span>
          <div>
            <h2 id="trust-title">Fichiers de confiance</h2>
            <p>Importez les trois fichiers officiels produits par le registre de l’ENSP Maroua.</p>
          </div>
          <span :class="['trust-status', ready ? 'is-ready' : 'is-pending']">
            {{ ready ? 'Fichiers prêts' : 'Import requis' }}
          </span>
        </div>

        <div class="trust-grid">
          <article class="trust-file" :class="{ 'is-loaded': files.rootPublicKey.text }">
            <div class="trust-file__heading">
              <div>
                <h3>Clé publique racine</h3>
                <p>Formats acceptés : .pem, .crt, .cer</p>
              </div>
              <span v-if="files.rootPublicKey.text" class="loaded-state">
                <AppIcon name="check" :size="14" />
                Chargé
              </span>
            </div>
            <strong>{{ files.rootPublicKey.name || 'Aucun fichier sélectionné' }}</strong>
            <label class="file-picker" :for="'root-key-input'">
              {{ files.rootPublicKey.text ? 'Remplacer' : 'Choisir un fichier' }}
            </label>
            <input
              id="root-key-input"
              class="visually-hidden"
              name="rootPublicKey"
              type="file"
              accept=".pem,.crt,.cer"
              @change="loadFile('rootPublicKey', $event)"
            />
          </article>

          <article class="trust-file" :class="{ 'is-loaded': files.trustBundle.text }">
            <div class="trust-file__heading">
              <div>
                <h3>Bundle de confiance JWS</h3>
                <p>Formats acceptés : .jws, .txt</p>
              </div>
              <span v-if="files.trustBundle.text" class="loaded-state">
                <AppIcon name="check" :size="14" />
                Chargé
              </span>
            </div>
            <strong>{{ files.trustBundle.name || 'Aucun fichier sélectionné' }}</strong>
            <label class="file-picker" for="trust-bundle-input">
              {{ files.trustBundle.text ? 'Remplacer' : 'Choisir un fichier' }}
            </label>
            <input
              id="trust-bundle-input"
              class="visually-hidden"
              name="trustBundle"
              type="file"
              accept=".jws,.txt"
              @change="loadFile('trustBundle', $event)"
            />
          </article>

          <article class="trust-file" :class="{ 'is-loaded': files.snapshot.text }">
            <div class="trust-file__heading">
              <div>
                <h3>Instantané du registre JWS</h3>
                <p>Formats acceptés : .jws, .txt</p>
              </div>
              <span v-if="files.snapshot.text" class="loaded-state">
                <AppIcon name="check" :size="14" />
                Chargé
              </span>
              <span v-else class="required-state">Requis</span>
            </div>
            <strong>{{ files.snapshot.name || 'Aucun fichier sélectionné' }}</strong>
            <label class="file-picker" for="snapshot-input">
              {{ files.snapshot.text ? 'Remplacer' : 'Choisir un fichier' }}
            </label>
            <input
              id="snapshot-input"
              class="visually-hidden"
              name="snapshot"
              type="file"
              accept=".jws,.txt"
              @change="loadFile('snapshot', $event)"
            />
          </article>
        </div>
      </section>

      <section class="panel step-panel" aria-labelledby="verify-title">
        <div class="step-heading">
          <span class="step-number" aria-hidden="true">3</span>
          <div>
            <h2 id="verify-title">Vérifier le diplôme</h2>
            <p>Contrôle local de la signature et de l’état dans l’instantané du registre.</p>
          </div>
          <BaseButton :disabled="verifying || !ready" @click="verify">
            <AppIcon name="shield" :size="18" />
            {{ verifying ? 'Vérification…' : 'Vérifier le diplôme' }}
          </BaseButton>
        </div>

        <p v-if="error" class="error" role="alert">
          <AppIcon name="alert" :size="18" />
          <span>{{ error }}</span>
        </p>

        <article
          v-if="report"
          class="result-card"
          :data-result="report.result"
          aria-labelledby="verification-result-title"
          aria-live="polite"
        >
          <div class="result-heading">
            <span class="result-icon">
              <AppIcon :name="resultIcon" :size="28" :stroke-width="2" />
            </span>
            <div>
              <StatusBadge :status="report.result" />
              <h2 id="verification-result-title">{{ resultTitle }}</h2>
              <p>{{ report.message }}</p>
              <small>Vérifié le {{ formatDate(report.verifiedAt) }}</small>
            </div>
          </div>

          <dl v-if="report.claims" class="result-claims">
            <div><dt>Numéro</dt><dd>{{ claim('numero') }}</dd></div>
            <div><dt>Matricule</dt><dd>{{ claim('matricule') }}</dd></div>
            <div><dt>Nom</dt><dd>{{ claim('nom') }}</dd></div>
            <div><dt>Type</dt><dd>{{ claim('typeDiplome') }}</dd></div>
            <div><dt>Mention</dt><dd>{{ claim('mention') }}</dd></div>
            <div><dt>Département</dt><dd>{{ claim('departement') }}</dd></div>
            <div><dt>Spécialité</dt><dd>{{ claim('specialite') }}</dd></div>
            <div><dt>Version du registre</dt><dd>{{ report.registryVersion ?? '—' }}</dd></div>
          </dl>

          <p v-if="report.result === 'VALID'" class="compare-warning">
            <AppIcon name="alert" :size="18" />
            <span>
              Comparez ces informations avec le document imprimé et vérifiez les dispositifs
              physiques de sécurité.
            </span>
          </p>
        </article>
      </section>
    </main>
  </div>
</template>
