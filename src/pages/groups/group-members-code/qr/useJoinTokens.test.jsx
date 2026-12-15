import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../../services/groupJoinTokens.api.js', () => ({
  listJoinTokens: vi.fn(),
  revokeJoinToken: vi.fn(),
}));

vi.mock('../../../../services/groups.api.js', () => ({
  fetchGroupById: vi.fn(),
}));

import { JOIN_TOKEN_MAX_ACTIVE_PER_GROUP } from '../../../../constants/joinToken.constants.js';
import { listJoinTokens, revokeJoinToken } from '../../../../services/groupJoinTokens.api.js';
import { fetchGroupById } from '../../../../services/groups.api.js';
import useJoinTokens from './useJoinTokens.js';

const GROUP_ID = '100001';
const REVOKED_AND_INACTIVE_COUNT = 6;

const makeToken = (id, status = 'active') => ({
  id, token: `token-${id}`, label: null, status, neverExpires: false, expiresAt: '2099-01-01T00:00:00.000Z', maxUses: null, useCount: 0,
});

const makeTokens = (count, status) => Array.from({ length: count }, (_, index) => makeToken(index + 1, status));

describe('useJoinTokens', () => {
  let container;
  let root;
  let latest;

  function Harness({ groupId }) {
    latest = useJoinTokens(groupId);
    return null;
  }

  async function renderHook() {
    await act(async () => {
      root.render(createElement(Harness, { groupId: GROUP_ID }));
    });
  }

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    listJoinTokens.mockResolvedValue({ ok: true, status: 200, tokens: [makeToken(1), makeToken(2, 'revoked')] });
    revokeJoinToken.mockResolvedValue({ ok: true, status: 204 });
    fetchGroupById.mockResolvedValue({ storyName: 'Algorytmy 2026' });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('loads tokens and the group name', async () => {
    await renderHook();

    expect(listJoinTokens).toHaveBeenCalledWith(GROUP_ID);
    expect(fetchGroupById).toHaveBeenCalledWith(GROUP_ID);
    expect(latest.isLoading).toBe(false);
    expect(latest.tokens).toHaveLength(2);
    expect(latest.loadError).toBe('');
    expect(latest.groupName).toBe('Algorytmy 2026');
  });

  it('reloads the list on demand', async () => {
    await renderHook();
    listJoinTokens.mockResolvedValue({ ok: true, status: 200, tokens: [makeToken(1), makeToken(2), makeToken(3)] });
    await act(async () => {
      await latest.reload();
    });

    expect(latest.tokens).toHaveLength(3);
    expect(listJoinTokens).toHaveBeenCalledTimes(2);
  });

  it('exposes the API error text and stops loading when listing fails', async () => {
    listJoinTokens.mockResolvedValue({ ok: false, status: 500, tokens: [], error: 'Błąd serwera' });
    await renderHook();

    expect(latest.isLoading).toBe(false);
    expect(latest.loadError).toBe('Błąd serwera');
    expect(latest.tokens).toEqual([]);
  });

  it('falls back to the default load error label', async () => {
    listJoinTokens.mockResolvedValue({ ok: false, status: 500, tokens: [] });
    await renderHook();

    expect(latest.loadError).toBe('Nie udało się pobrać kodów QR.');
  });

  it('clears a previous load error after a successful reload', async () => {
    listJoinTokens.mockResolvedValueOnce({ ok: false, status: 500, tokens: [], error: 'x' });
    await renderHook();
    expect(latest.loadError).toBe('x');

    await act(async () => {
      await latest.reload();
    });

    expect(latest.loadError).toBe('');
    expect(latest.tokens).toHaveLength(2);
  });

  it('revokes a token and reloads the list', async () => {
    await renderHook();
    let outcome;
    await act(async () => {
      outcome = await latest.revoke({ id: 1 });
    });

    expect(revokeJoinToken).toHaveBeenCalledWith(GROUP_ID, 1);
    expect(outcome).toEqual({ ok: true });
    expect(listJoinTokens).toHaveBeenCalledTimes(2);
  });

  it('returns the API error when revoking fails and does not reload', async () => {
    revokeJoinToken.mockResolvedValue({ ok: false, status: 403, error: 'Brak uprawnień' });
    await renderHook();
    let outcome;
    await act(async () => {
      outcome = await latest.revoke({ id: 1 });
    });

    expect(outcome).toEqual({ ok: false, error: 'Brak uprawnień' });
    expect(listJoinTokens).toHaveBeenCalledTimes(1);
  });

  it('falls back to the default revoke error label', async () => {
    revokeJoinToken.mockResolvedValue({ ok: false, status: 500 });
    await renderHook();
    let outcome;
    await act(async () => {
      outcome = await latest.revoke({ id: 1 });
    });

    expect(outcome).toEqual({ ok: false, error: 'Nie udało się unieważnić kodu QR.' });
  });

  it('flags the limit at exactly the maximum of ACTIVE tokens', async () => {
    listJoinTokens.mockResolvedValue({
      ok: true,
      status: 200,
      tokens: makeTokens(JOIN_TOKEN_MAX_ACTIVE_PER_GROUP),
    });
    await renderHook();

    expect(latest.activeCount).toBe(JOIN_TOKEN_MAX_ACTIVE_PER_GROUP);
    expect(latest.isLimitReached).toBe(true);
  });

  it('does not count revoked, expired or exhausted tokens', async () => {
    const inactive = [
      ...makeTokens(2, 'revoked'),
      ...makeTokens(2, 'expired').map((token) => ({ ...token, id: token.id + 100 })),
      ...makeTokens(2, 'exhausted').map((token) => ({ ...token, id: token.id + 200 })),
    ];
    expect(inactive).toHaveLength(REVOKED_AND_INACTIVE_COUNT);
    const almostFull = makeTokens(JOIN_TOKEN_MAX_ACTIVE_PER_GROUP - 1).map((token) => ({ ...token, id: token.id + 300 }));
    listJoinTokens.mockResolvedValue({ ok: true, status: 200, tokens: [...almostFull, ...inactive] });
    await renderHook();

    expect(latest.activeCount).toBe(JOIN_TOKEN_MAX_ACTIVE_PER_GROUP - 1);
    expect(latest.isLimitReached).toBe(false);
  });
});
