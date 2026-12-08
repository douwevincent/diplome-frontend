import {
  compactVerify,
  decodeProtectedHeader,
  importSPKI,
  importX509,
} from 'jose';

export type DocumentStatus = 'VALID' | 'REVOKED' | 'REPLACED';
export type VerificationOutcome =
  | 'VALID'
  | 'INVALID_SIGNATURE'
  | 'UNKNOWN_KEY'
  | 'REVOKED'
  | 'REPLACED'
  | 'NOT_FOUND'
  | 'REGISTRY_MISMATCH'
  | 'STALE_REGISTRY'
  | 'UNSUPPORTED_VERSION';

export interface TrustedKey {
  kid: string;
  usage: 'DOCUMENT_SIGNING' | 'REGISTRY_SIGNING';
  algorithm: 'ES256';
  status: 'ACTIVE' | 'VERIFY_ONLY' | 'REVOKED';
  validFrom: string;
  validUntil: string;
  publicKeyPem: string;
}

export interface TrustBundle {
  version: number;
  generatedAt: string;
  issuer: string;
  keys: TrustedKey[];
}

export interface DocumentClaims {
  version: number;
  documentId: string;
  revision: number;
  issuer: string;
  numero: string;
  matricule: string;
  nom: string;
  dateNaissance?: string;
  lieuNaissance?: string;
  typeDiplome?: string;
  session?: string;
  anneeDelivrance?: string;
  /** Historical QRs may contain legacy free-form labels and must remain displayable. */
  mention?: string;
  departement?: string;
  specialite?: string;
  issuedAt: string;
}

export interface RegistryEntry {
  documentId: string;
  numero: string;
  status: DocumentStatus;
  revision: number;
  issuedAt?: string | null;
  statusChangedAt?: string | null;
}

export interface RegistrySnapshot {
  formatVersion: number;
  registryVersion: number;
  generatedAt: string;
  issuer: string;
  documents: RegistryEntry[];
}

export interface VerificationReport {
  result: VerificationOutcome;
  message: string;
  keyId?: string;
  claims?: DocumentClaims;
  registryStatus?: DocumentStatus;
  registryVersion?: number;
  verifiedAt: string;
}

export interface OfflineVerificationInput {
  documentJws: string;
  snapshotJws: string;
  trustBundleJws: string;
  rootPublicKeyPem: string;
  installedRegistryVersion?: number;
  maximumSnapshotAgeDays?: number;
  now?: Date;
}

export async function verifyOfflineDocument(
  input: OfflineVerificationInput,
): Promise<VerificationReport> {
  const now = input.now ?? new Date();
  try {
    const bundle = await verifyTrustBundle(input.trustBundleJws, input.rootPublicKeyPem, now);
    const verifiedDocument = await verifyDocument(input.documentJws, bundle, now);
    const snapshot = await verifyRegistrySnapshot(input.snapshotJws, bundle, now);

    if (snapshot.registryVersion < (input.installedRegistryVersion ?? 0)) {
      return report('STALE_REGISTRY', 'L’instantané fourni est plus ancien que celui installé.', {
        keyId: verifiedDocument.keyId,
        now,
      });
    }
    const maximumAge = input.maximumSnapshotAgeDays ?? 90;
    if (toDate(snapshot.generatedAt).getTime() < now.getTime() - maximumAge * 86_400_000) {
      return report('STALE_REGISTRY', 'L’instantané du registre est trop ancien.', {
        keyId: verifiedDocument.keyId,
        claims: verifiedDocument.claims,
        registryVersion: snapshot.registryVersion,
        now,
      });
    }

    const entry = snapshot.documents.find(
      (document) => document.documentId === verifiedDocument.claims.documentId,
    );
    if (!entry) {
      return report('NOT_FOUND', 'Le diplôme n’existe pas dans le registre.', {
        keyId: verifiedDocument.keyId,
        claims: verifiedDocument.claims,
        registryVersion: snapshot.registryVersion,
        now,
      });
    }
    if (entry.numero !== verifiedDocument.claims.numero || entry.revision !== verifiedDocument.claims.revision) {
      return report('REGISTRY_MISMATCH', 'Les données signées diffèrent du registre.', {
        keyId: verifiedDocument.keyId,
        claims: verifiedDocument.claims,
        registryStatus: entry.status,
        registryVersion: snapshot.registryVersion,
        now,
      });
    }

    const result: VerificationOutcome =
      entry.status === 'VALID' ? 'VALID' : entry.status === 'REVOKED' ? 'REVOKED' : 'REPLACED';
    return report(
      result,
      entry.status === 'VALID'
        ? 'Signature et statut du registre valides.'
        : entry.status === 'REVOKED'
          ? 'La signature est valide, mais le diplôme est révoqué.'
          : 'La signature est valide, mais le diplôme a été remplacé.',
      {
        keyId: verifiedDocument.keyId,
        claims: verifiedDocument.claims,
        registryStatus: entry.status,
        registryVersion: snapshot.registryVersion,
        now,
      },
    );
  } catch (error) {
    if (error instanceof VerificationError) {
      return report(error.outcome, error.message, { keyId: error.keyId, now });
    }
    return report('INVALID_SIGNATURE', 'Le QR code ou le registre est illisible.', { now });
  }
}

export async function verifyTrustBundle(
  signedBundle: string,
  rootPublicKeyPem: string,
  now = new Date(),
): Promise<TrustBundle> {
  const header = decodeProtectedHeader(signedBundle);
  if (header.alg !== 'ES256' || header.typ !== 'enspm-trust+jws') {
    throw new VerificationError('UNSUPPORTED_VERSION', 'Bundle de confiance non pris en charge.');
  }
  const key = await importVerificationKey(rootPublicKeyPem);
  let payload: Uint8Array;
  try {
    ({ payload } = await compactVerify(signedBundle, key, { algorithms: ['ES256'] }));
  } catch {
    throw new VerificationError('INVALID_SIGNATURE', 'La signature du bundle de confiance est invalide.');
  }
  const bundle = parsePayload<TrustBundle>(payload);
  if (!bundle.keys?.length || !bundle.issuer) {
    throw new VerificationError('INVALID_SIGNATURE', 'Bundle de confiance incomplet.');
  }
  if (bundle.generatedAt && toDate(bundle.generatedAt).getTime() > now.getTime() + 86_400_000) {
    throw new VerificationError('INVALID_SIGNATURE', 'Bundle de confiance daté dans le futur.');
  }
  return bundle;
}

export async function verifyDocument(
  token: string,
  bundle: TrustBundle,
  now = new Date(),
): Promise<{ keyId: string; claims: DocumentClaims }> {
  const header = safeHeader(token);
  if (header.alg !== 'ES256' || header.typ !== 'enspm-diplome+jws' || typeof header.kid !== 'string') {
    throw new VerificationError('UNSUPPORTED_VERSION', 'Format du QR non pris en charge.', asString(header.kid));
  }
  const trusted = findKey(bundle, header.kid, 'DOCUMENT_SIGNING', now);
  const key = await importVerificationKey(trusted.publicKeyPem);
  let payload: Uint8Array;
  try {
    ({ payload } = await compactVerify(token, key, { algorithms: ['ES256'] }));
  } catch {
    throw new VerificationError('INVALID_SIGNATURE', 'La signature du QR est invalide.', trusted.kid);
  }
  const claims = parsePayload<DocumentClaims>(payload);
  if (claims.version !== 1 || !claims.documentId || !claims.numero || !claims.issuedAt) {
    throw new VerificationError('UNSUPPORTED_VERSION', 'Version du QR non prise en charge.', trusted.kid);
  }
  return { keyId: trusted.kid, claims };
}

export async function verifyRegistrySnapshot(
  token: string,
  bundle: TrustBundle,
  now = new Date(),
): Promise<RegistrySnapshot> {
  const header = safeHeader(token);
  if (header.alg !== 'ES256' || header.typ !== 'enspm-registry+jws' || typeof header.kid !== 'string') {
    throw new VerificationError('UNSUPPORTED_VERSION', 'Format du registre non pris en charge.', asString(header.kid));
  }
  const trusted = findKey(bundle, header.kid, 'REGISTRY_SIGNING', now);
  const key = await importVerificationKey(trusted.publicKeyPem);
  let payload: Uint8Array;
  try {
    ({ payload } = await compactVerify(token, key, { algorithms: ['ES256'] }));
  } catch {
    throw new VerificationError('INVALID_SIGNATURE', 'La signature du registre est invalide.', trusted.kid);
  }
  const snapshot = parsePayload<RegistrySnapshot>(payload);
  if (snapshot.formatVersion !== 1 || !snapshot.registryVersion || !Array.isArray(snapshot.documents)) {
    throw new VerificationError('UNSUPPORTED_VERSION', 'Registre non pris en charge.', trusted.kid);
  }
  return snapshot;
}

async function importVerificationKey(pem: string): Promise<CryptoKey> {
  return pem.includes('BEGIN CERTIFICATE')
    ? importX509(pem, 'ES256')
    : importSPKI(pem, 'ES256');
}

function findKey(
  bundle: TrustBundle,
  kid: string,
  usage: TrustedKey['usage'],
  now: Date,
): TrustedKey {
  const key = bundle.keys.find((candidate) => candidate.kid === kid && candidate.usage === usage);
  if (!key || key.status === 'REVOKED') {
    throw new VerificationError('UNKNOWN_KEY', 'La clé de signature est inconnue ou révoquée.', kid);
  }
  if (
    (key.validFrom && now.getTime() < toDate(key.validFrom).getTime()) ||
    (key.validUntil && now.getTime() > toDate(key.validUntil).getTime())
  ) {
    throw new VerificationError('UNKNOWN_KEY', 'La clé est hors de sa période de validité.', kid);
  }
  return key;
}

function safeHeader(token: string): Record<string, unknown> {
  try {
    return decodeProtectedHeader(token);
  } catch {
    throw new VerificationError('INVALID_SIGNATURE', 'En-tête JWS illisible.');
  }
}

function parsePayload<T>(payload: Uint8Array): T {
  try {
    return JSON.parse(new TextDecoder().decode(payload)) as T;
  } catch {
    throw new VerificationError('INVALID_SIGNATURE', 'Contenu JWS illisible.');
  }
}

function toDate(value: string | number): Date {
  if (typeof value === 'number') return new Date(value * 1000);
  return new Date(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function report(
  result: VerificationOutcome,
  message: string,
  options: {
    keyId?: string;
    claims?: DocumentClaims;
    registryStatus?: DocumentStatus;
    registryVersion?: number;
    now: Date;
  },
): VerificationReport {
  return {
    result,
    message,
    keyId: options.keyId,
    claims: options.claims,
    registryStatus: options.registryStatus,
    registryVersion: options.registryVersion,
    verifiedAt: options.now.toISOString(),
  };
}

export class VerificationError extends Error {
  constructor(
    readonly outcome: VerificationOutcome,
    message: string,
    readonly keyId?: string,
  ) {
    super(message);
    this.name = 'VerificationError';
  }
}
