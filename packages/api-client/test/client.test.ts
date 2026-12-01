import { describe, expect, it, vi } from 'vitest';
import { DiplomeApiClient } from '../src';

describe('DiplomeApiClient', () => {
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
});
