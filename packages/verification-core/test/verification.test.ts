import {
  exportSPKI,
  generateKeyPair,
  SignJWT,
} from 'jose';
import { describe, expect, it } from 'vitest';
import {
  verifyOfflineDocument,
  type RegistrySnapshot,
  type TrustBundle,
} from '../src';

async function fixture(status: 'VALID' | 'REVOKED' = 'VALID', mention?: string) {
  const root = await generateKeyPair('ES256');
  const document = await generateKeyPair('ES256');
  const registry = await generateKeyPair('ES256');
  const issuedAt = new Date().toISOString();

  const bundle: TrustBundle = {
    version: 1,
    generatedAt: issuedAt,
    issuer: 'ENSP Maroua',
    keys: [
      {
        kid: 'doc-1',
        usage: 'DOCUMENT_SIGNING',
        algorithm: 'ES256',
        status: 'ACTIVE',
        validFrom: '2020-01-01T00:00:00Z',
        validUntil: '2099-01-01T00:00:00Z',
        publicKeyPem: await exportSPKI(document.publicKey),
      },
      {
        kid: 'registry-1',
        usage: 'REGISTRY_SIGNING',
        algorithm: 'ES256',
        status: 'ACTIVE',
        validFrom: '2020-01-01T00:00:00Z',
        validUntil: '2099-01-01T00:00:00Z',
        publicKeyPem: await exportSPKI(registry.publicKey),
      },
    ],
  };
  const trustBundleJws = await new SignJWT(bundle as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'ES256', kid: 'root-1', typ: 'enspm-trust+jws' })
    .sign(root.privateKey);

  const claims = {
    version: 1,
    documentId: 'doc-uuid',
    revision: 1,
    issuer: 'ENSP Maroua',
    numero: '01LSI/26/001',
    matricule: '00E300F',
    nom: 'ETUDIANT Test',
    ...(mention ? { mention } : {}),
    issuedAt,
  };
  const documentJws = await new SignJWT(claims)
    .setProtectedHeader({ alg: 'ES256', kid: 'doc-1', typ: 'enspm-diplome+jws' })
    .sign(document.privateKey);
  const snapshot: RegistrySnapshot = {
    formatVersion: 1,
    registryVersion: 4,
    generatedAt: issuedAt,
    issuer: 'ENSP Maroua',
    documents: [
      {
        documentId: 'doc-uuid',
        numero: '01LSI/26/001',
        revision: 1,
        status,
      },
    ],
  };
  const snapshotJws = await new SignJWT(snapshot as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'ES256', kid: 'registry-1', typ: 'enspm-registry+jws' })
    .sign(registry.privateKey);

  return {
    documentJws,
    snapshotJws,
    trustBundleJws,
    rootPublicKeyPem: await exportSPKI(root.publicKey),
  };
}

describe('offline verification', () => {
  it('verifies a valid signed document against a signed registry', async () => {
    const values = await fixture();
    const report = await verifyOfflineDocument(values);
    expect(report.result).toBe('VALID');
    expect(report.claims?.numero).toBe('01LSI/26/001');
  });

  it('rejects a tampered document', async () => {
    const values = await fixture();
    const tampered = `${values.documentJws.slice(0, -3)}abc`;
    const report = await verifyOfflineDocument({ ...values, documentJws: tampered });
    expect(report.result).toBe('INVALID_SIGNATURE');
  });

  it('reports a revoked registry status', async () => {
    const report = await verifyOfflineDocument(await fixture('REVOKED'));
    expect(report.result).toBe('REVOKED');
  });

  it.each([
    'Bien',
    'Très Bien',
    'Bien / Second Class Hons.Lower Division',
  ])('keeps a historical mention claim displayable: %s', async (mention) => {
    const report = await verifyOfflineDocument(await fixture('VALID', mention));
    expect(report.result).toBe('VALID');
    expect(report.claims?.mention).toBe(mention);
  });
});
