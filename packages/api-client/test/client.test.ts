import { describe, expect, it, vi } from 'vitest';
import { DiplomeApiClient, MENTION_VALUES } from '../src';

describe('DiplomeApiClient', () => {
  it('exposes the canonical mention contract', () => {
    expect(MENTION_VALUES).toEqual([
      'Passable / Pass.',
      'Assez-Bien / Third Class',
      'Bien / Second Class Hons. Lower Division',
      'Très-Bien / Second Class Hons. Upper Division',
      'Excellent / First Class',
    ]);
  });

  it('adds the JWT and serializes query parameters', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ content: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });

    const client = new DiplomeApiClient('/api', () => 'token-test');
    await client.listDiplomas({ q: '00E300F', signed: true, page: 2 });

    const [url, options] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain('/api/diplomes?q=00E300F&signed=true&page=2');
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer token-test');
  });

  it('exposes backend errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'Conflit métier' }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });

    const client = new DiplomeApiClient();
    await expect(client.deleteDiploma(4)).rejects.toMatchObject({
      status: 409,
      message: 'Conflit métier',
    });
  });

  it('sends a canonical mention when updating a diploma', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({}), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });

    const client = new DiplomeApiClient();
    await client.updateDiploma(4, {
      id: 4,
      numeroDiplome: 'DIP-2026-001285',
      typeDiplome: { id: 1, code: 'ING', description: 'Ingénieur de conception' },
      session: 'Septembre 2026',
      mention: 'Bien / Second Class Hons. Lower Division',
      anneeDelivrance: '2026-09-30',
      parcours: {
        id: 1,
        specialite: { id: 1, code: 'GI', intitule: 'Génie informatique' },
        departement: {
          id: 1,
          code: 'INFO',
          intitule: 'Informatique et Télécommunications',
        },
      },
      etudiant: {
        id: null,
        matricule: 'MAT-2024007',
        nom: 'Aïssatou Ngo Bakari',
        dateDeNaissance: '2002-04-14',
        lieuDeNaissance: 'Maroua',
      },
    });

    const [url, options] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://example.test/api/diplomes/4');
    expect(options.method).toBe('PUT');
    expect(JSON.parse(options.body as string).mention).toBe(
      'Bien / Second Class Hons. Lower Division',
    );
  });
});
