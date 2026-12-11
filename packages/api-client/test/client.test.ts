import { describe, expect, it, vi } from 'vitest';
import { DiplomeApiClient, MENTION_VALUES, type AuthTokens } from '../src';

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

  it('previews a CSV or Excel file before import', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          format: 'XLSX',
          sheet: 'Diplomes',
          fields: [],
          sourceColumns: [],
          suggestedMapping: {},
          unmappedRequired: [],
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });

    const file = new File(['contenu'], 'diplomes.xlsx');
    const client = new DiplomeApiClient('/api', () => 'token-test');
    await client.previewImport(file);

    const [url, options] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://example.test/api/diplomes/import/preview');
    expect(options.method).toBe('POST');
    expect((options.body as FormData).get('file')).toBe(file);
  });

  it('imports a file with its JSON column mapping', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ imported: 2, skipped: 0, errors: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });

    const file = new File(['contenu'], 'diplomes.csv');
    const client = new DiplomeApiClient('/api');
    await client.importDiplomas(file, {
      numero_diplome: 4,
      matricule: 0,
    });

    const [url, options] = fetchMock.mock.calls[0]!;
    const body = options.body as FormData;
    const mapping = body.get('mapping');
    expect(String(url)).toBe('https://example.test/api/diplomes/import');
    expect(body.get('file')).toBe(file);
    expect(mapping).toBeInstanceOf(Blob);
    expect(await (mapping as Blob).text()).toBe(
      JSON.stringify({ columns: { numero_diplome: 4, matricule: 0 } }),
    );
  });

  it('downloads the QR archive for a delivery year', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('archive', {
        status: 200,
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': 'attachment; filename="qrcodes-2026.zip"',
        },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });

    const client = new DiplomeApiClient('/api', () => 'token-test');
    const archive = await client.downloadQrArchive({ year: 2026 });

    const [url, options] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://example.test/api/generate/qr?year=2026');
    expect(options.method).toBe('POST');
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer token-test');
    expect(archive.filename).toBe('qrcodes-2026.zip');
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

  it('notifies the app when an authenticated request is rejected', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'Session expirée' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
    const onUnauthorized = vi.fn();
    const client = new DiplomeApiClient('/api', () => 'expired-token', onUnauthorized);

    await expect(client.listDiplomas()).rejects.toMatchObject({
      status: 401,
      message: 'Session expirée',
    });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('refreshes an expired access token and retries the request', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'JWT expiré' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            jwt: 'access-token-new',
            refreshToken: 'refresh-token-new',
            tokenType: 'Bearer',
            expiresIn: 300,
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ content: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
    const onUnauthorized = vi.fn();
    const onTokensUpdated = vi.fn();
    let accessToken = 'access-token-expired';
    let refreshToken = 'refresh-token-old';
    onTokensUpdated.mockImplementation((tokens: AuthTokens) => {
      accessToken = tokens.jwt;
      refreshToken = tokens.refreshToken;
    });
    const client = new DiplomeApiClient(
      '/api',
      () => accessToken,
      onUnauthorized,
      () => refreshToken,
      onTokensUpdated,
    );

    await expect(client.listDiplomas()).resolves.toEqual({ content: [] });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    const [refreshUrl, refreshOptions] = fetchMock.mock.calls[1]!;
    expect(String(refreshUrl)).toBe('https://example.test/api/auth/refresh');
    expect(JSON.parse(refreshOptions.body as string)).toEqual({
      refreshToken: 'refresh-token-old',
    });
    expect(new Headers(refreshOptions.headers).get('Authorization')).toBeNull();
    expect(onTokensUpdated).toHaveBeenCalledWith({
      jwt: 'access-token-new',
      refreshToken: 'refresh-token-new',
      tokenType: 'Bearer',
      expiresIn: 300,
    });

    const [, retryOptions] = fetchMock.mock.calls[2]!;
    expect(new Headers(retryOptions.headers).get('Authorization')).toBe(
      'Bearer access-token-new',
    );
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('uses a single refresh request for concurrent rejected requests', async () => {
    let protectedRequests = 0;
    let refreshRequests = 0;
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      if (String(url).endsWith('/auth/refresh')) {
        refreshRequests += 1;
        await Promise.resolve();
        return new Response(
          JSON.stringify({
            jwt: 'access-token-new',
            refreshToken: 'refresh-token-new',
            tokenType: 'Bearer',
            expiresIn: 300,
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }

      protectedRequests += 1;
      if (protectedRequests <= 2) {
        return new Response(JSON.stringify({ error: 'JWT expiré' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ content: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
    let accessToken = 'access-token-expired';
    let refreshToken = 'refresh-token-old';
    const client = new DiplomeApiClient(
      '/api',
      () => accessToken,
      vi.fn(),
      () => refreshToken,
      (tokens) => {
        accessToken = tokens.jwt;
        refreshToken = tokens.refreshToken;
      },
    );

    await Promise.all([client.listDiplomas(), client.listDiplomas()]);

    expect(refreshRequests).toBe(1);
    expect(protectedRequests).toBe(4);
  });

  it('revokes the current refresh token on logout', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
    const client = new DiplomeApiClient('/api');

    await client.logout('refresh-token-current');

    const [url, options] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://example.test/api/auth/logout');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body as string)).toEqual({
      refreshToken: 'refresh-token-current',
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
        specialite: {
          id: 1,
          code: 'GI',
          intitule: 'Génie informatique',
          departement: {
            id: 1,
            code: 'INFO',
            intitule: 'Informatique et Télécommunications',
          },
        },
        typeDiplome: { id: 1, code: 'ING', description: 'Ingénieur de conception' },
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

  it('updates an active student with the editable identity fields', async () => {
    const updatedStudent = {
      id: 4,
      matricule: 'MAT-2024012',
      nom: 'Aïssatou Ngo Bakari',
      dateDeNaissance: '2002-04-15',
      lieuDeNaissance: 'Garoua',
      deleted: false,
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(updatedStudent), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });

    const client = new DiplomeApiClient();
    await expect(
      client.updateStudent(4, {
        matricule: 'MAT-2024012',
        nom: 'Aïssatou Ngo Bakari',
        dateDeNaissance: '2002-04-15',
        lieuDeNaissance: 'Garoua',
      }),
    ).resolves.toEqual(updatedStudent);

    const [url, options] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://example.test/api/etudiants/4');
    expect(options.method).toBe('PUT');
    expect(JSON.parse(options.body as string)).toEqual({
      matricule: 'MAT-2024012',
      nom: 'Aïssatou Ngo Bakari',
      dateDeNaissance: '2002-04-15',
      lieuDeNaissance: 'Garoua',
    });
  });

  it('creates, updates and restores reference data with the expected payloads', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ id: 1, label: 'Référentiel' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { origin: 'https://example.test' } });

    const client = new DiplomeApiClient();
    await client.createReference('departements', {
      code: 'INFO',
      intitule: 'Informatique et Télécommunications',
      intituleEn: 'Computer Science and Telecommunications',
    });
    await client.updateReference('specialites', 3, {
      code: 'GI',
      intitule: 'Génie informatique',
      intituleEn: 'Software Engineering',
      departementId: 1,
    });
    await client.updateReference('types-diplomes', 4, {
      code: 'ING',
      description: 'Ingénieur de conception',
      descriptionEn: 'Engineering degree',
    });
    await client.createReference('parcours', {
      specialiteId: 3,
      typeDiplomeId: 4,
    });
    await client.updateReference('parcours', 5, {
      specialiteId: 3,
      typeDiplomeId: 2,
    });
    await client.restoreReference('types-diplomes', 4);

    const [createUrl, createOptions] = fetchMock.mock.calls[0]!;
    expect(String(createUrl)).toBe('https://example.test/api/departements');
    expect(createOptions.method).toBe('POST');
    expect(JSON.parse(createOptions.body as string)).toEqual({
      code: 'INFO',
      intitule: 'Informatique et Télécommunications',
      intituleEn: 'Computer Science and Telecommunications',
    });

    const [updateUrl, updateOptions] = fetchMock.mock.calls[1]!;
    expect(String(updateUrl)).toBe('https://example.test/api/specialites/3');
    expect(updateOptions.method).toBe('PUT');
    expect(JSON.parse(updateOptions.body as string)).toEqual({
      code: 'GI',
      intitule: 'Génie informatique',
      intituleEn: 'Software Engineering',
      departementId: 1,
    });

    const [typeUrl, typeOptions] = fetchMock.mock.calls[2]!;
    expect(String(typeUrl)).toBe('https://example.test/api/types-diplomes/4');
    expect(typeOptions.method).toBe('PUT');
    expect(JSON.parse(typeOptions.body as string)).toEqual({
      code: 'ING',
      description: 'Ingénieur de conception',
      descriptionEn: 'Engineering degree',
    });

    const [createParcoursUrl, createParcoursOptions] = fetchMock.mock.calls[3]!;
    expect(String(createParcoursUrl)).toBe('https://example.test/api/parcours');
    expect(createParcoursOptions.method).toBe('POST');
    expect(JSON.parse(createParcoursOptions.body as string)).toEqual({
      specialiteId: 3,
      typeDiplomeId: 4,
    });

    const [updateParcoursUrl, updateParcoursOptions] = fetchMock.mock.calls[4]!;
    expect(String(updateParcoursUrl)).toBe('https://example.test/api/parcours/5');
    expect(updateParcoursOptions.method).toBe('PUT');
    expect(JSON.parse(updateParcoursOptions.body as string)).toEqual({
      specialiteId: 3,
      typeDiplomeId: 2,
    });

    const [restoreUrl, restoreOptions] = fetchMock.mock.calls[5]!;
    expect(String(restoreUrl)).toBe('https://example.test/api/types-diplomes/4/restore');
    expect(restoreOptions.method).toBe('POST');
    expect(restoreOptions.body).toBeUndefined();
  });
});
