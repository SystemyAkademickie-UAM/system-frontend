import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createJoinToken, listJoinTokens, revokeJoinToken } from './groupJoinTokens.api.js';

const GROUP_ID = '100001';

function jsonResponse(status, body) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('groupJoinTokens.api', () => {
  let fetchMock;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists tokens with GET on the public group id', async () => {
    const tokens = [{ id: 1, token: 'x', status: 'active', neverExpires: true, expiresAt: null }];
    fetchMock.mockResolvedValue(jsonResponse(200, tokens));

    const result = await listJoinTokens(GROUP_ID);

    expect(fetchMock.mock.calls[0][0]).toMatch(new RegExp(`/groups/${GROUP_ID}/join-tokens$`));
    expect(fetchMock.mock.calls[0][1].method).toBe('GET');
    expect(result).toEqual({ ok: true, status: 200, tokens });
  });

  it('returns an error result when listing fails', async () => {
    fetchMock.mockResolvedValue(jsonResponse(403, { message: 'Forbidden resource' }));

    const result = await listJoinTokens(GROUP_ID);

    expect(result.ok).toBe(false);
    expect(result.status).toBe(403);
    expect(result.tokens).toEqual([]);
  });

  it.each([
    [{ ttlMinutes: 1440 }],
    [{ ttlMinutes: null, maxUses: 5, label: 'Lab 1' }],
  ])('creates a token with POST body %j', async (input) => {
    const created = { id: 2, token: 'abc', expiresAt: null, neverExpires: true };
    fetchMock.mockResolvedValue(jsonResponse(201, created));

    const result = await createJoinToken(GROUP_ID, input);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(new RegExp(`/groups/${GROUP_ID}/join-tokens$`));
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual(input);
    expect(result).toEqual({ ok: true, status: 201, token: created });
  });

  it('reports HTTP 409 on create when the active-token cap is reached', async () => {
    fetchMock.mockResolvedValue(jsonResponse(409, { message: 'limit' }));

    const result = await createJoinToken(GROUP_ID, { ttlMinutes: 1440 });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(409);
  });

  it('revokes with DELETE and treats 204 as success', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    const result = await revokeJoinToken(GROUP_ID, 7);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(new RegExp(`/groups/${GROUP_ID}/join-tokens/7$`));
    expect(init.method).toBe('DELETE');
    expect(result).toEqual({ ok: true, status: 204 });
  });

  it('returns not_found as an error on revoke', async () => {
    fetchMock.mockResolvedValue(jsonResponse(404, { code: 'not_found' }));

    const result = await revokeJoinToken(GROUP_ID, 99);

    expect(result.ok).toBe(false);
    expect(result.status).toBe(404);
  });
});
