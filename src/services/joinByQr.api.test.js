import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { confirmJoin, fetchJoinPreview } from './joinByQr.api.js';

const TOKEN = 'AbCdEfGhIjKlMnOpQrSt_-0123456789abcdefghi';
const GROUP = { id: 100001, name: 'Algorytmy', lecturerName: 'Jan Kowalski' };

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('joinByQr.api', () => {
  let fetchMock;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maps a usable preview (200 ready) and uses GET on the token path', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { code: 'ready', group: GROUP, expiresAt: null }));

    const result = await fetchJoinPreview(TOKEN);

    expect(fetchMock.mock.calls[0][0]).toMatch(new RegExp(`/join/${TOKEN}$`));
    expect(fetchMock.mock.calls[0][1].method).toBe('GET');
    expect(result).toMatchObject({ ok: true, code: 'ready', group: GROUP, expiresAt: null });
  });

  it('maps already_member', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { code: 'already_member', group: GROUP, expiresAt: null }));

    expect(await fetchJoinPreview(TOKEN)).toMatchObject({ ok: true, code: 'already_member' });
  });

  it.each([
    [410, 'expired'],
    [410, 'revoked'],
    [410, 'exhausted'],
    [404, 'not_found'],
    [403, 'not_student'],
    [403, 'wrong_organization'],
  ])('maps HTTP %i %s to a failed result', async (status, code) => {
    fetchMock.mockResolvedValue(jsonResponse(status, { code }));

    expect(await fetchJoinPreview(TOKEN)).toMatchObject({ ok: false, code, status });
  });

  it('maps 401 without a body code to unauthorized', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { message: 'Unauthorized' }));

    expect(await fetchJoinPreview(TOKEN)).toMatchObject({ ok: false, code: 'unauthorized' });
  });

  it('maps 429 to rate_limited', async () => {
    fetchMock.mockResolvedValue(jsonResponse(429, { message: 'ThrottlerException: Too Many Requests' }));

    expect(await fetchJoinPreview(TOKEN)).toMatchObject({ ok: false, code: 'rate_limited' });
  });

  it('maps a thrown fetch to network_error', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    expect(await fetchJoinPreview(TOKEN)).toMatchObject({ ok: false, code: 'network_error' });
    expect(await confirmJoin(TOKEN)).toMatchObject({ ok: false, code: 'network_error' });
  });

  it('does not trust a failure code in a 2xx body', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { code: 'expired' }));

    expect(await fetchJoinPreview(TOKEN)).toMatchObject({ ok: false, code: 'error' });
  });

  it('confirms with POST and returns the public group id', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { code: 'enrolled', groupId: 100001, enrollmentId: 55 }));

    const result = await confirmJoin(TOKEN);

    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
    expect(result).toMatchObject({ ok: true, code: 'enrolled', groupId: 100001, enrollmentId: 55 });
  });
});
