/**
 * @file groups.api.test.js
 * @description Tests for groups catalog mapping and per-account hidden group toggle API calls.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchGroupsCatalog, fetchUserGroups, setGroupHidden } from './groups.api.js';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('groups.api hidden groups support', () => {
  let fetchMock;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maps isHidden on myGroups and defaults it to false on otherGroups in fetchGroupsCatalog', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        myGroups: [
          { id: 100001, groupName: 'Algorytmy', subjectName: 'ASD', lecturers: 'Jan Nowak', isHidden: false },
          { id: 100002, groupName: 'Bazy', subjectName: 'BD', lecturers: 'Anna Kowalska', isHidden: true },
        ],
        otherGroups: [
          { id: 100003, groupName: 'Sieci', subjectName: 'SK', lecturers: 'Piotr Zielinski' },
        ],
      }),
    );

    const catalog = await fetchGroupsCatalog();

    expect(catalog.myGroups).toHaveLength(2);
    expect(catalog.myGroups[0]).toMatchObject({ id: '100001', isMine: true, isHidden: false });
    expect(catalog.myGroups[1]).toMatchObject({ id: '100002', isMine: true, isHidden: true });
    expect(catalog.otherGroups).toHaveLength(1);
    expect(catalog.otherGroups[0]).toMatchObject({ id: '100003', isMine: false, isHidden: false });
  });

  it('maps isHidden in fetchUserGroups', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        groups: [
          { id: 100005, groupName: 'Kompilatory', subjectName: 'KK', lecturers: 'Jan Nowak', isHidden: true },
        ],
      }),
    );

    const groups = await fetchUserGroups();

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ id: '100005', isMine: true, isHidden: true });
  });

  it('sends PUT /groups/:groupId/hidden to hide a group', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ groupId: 100001, isHidden: true }));

    const result = await setGroupHidden('100001', true);

    expect(result).toEqual({ ok: true, isHidden: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url.endsWith('/groups/100001/hidden')).toBe(true);
    expect(init.method).toBe('PUT');
    expect(init.credentials).toBe('include');
    expect(JSON.parse(init.body)).toEqual({ hidden: true });
  });

  it('sends PUT /groups/:groupId/hidden to unhide a group', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ groupId: 100001, isHidden: false }));

    const result = await setGroupHidden(100001, false);

    expect(result).toEqual({ ok: true, isHidden: false });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url.endsWith('/groups/100001/hidden')).toBe(true);
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body)).toEqual({ hidden: false });
  });

  it('returns error details when PUT /groups/:groupId/hidden fails', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ statusCode: 403, message: 'Forbidden: group access denied' }, 403));

    const result = await setGroupHidden('100001', true);

    expect(result).toEqual({ ok: false, error: 'Forbidden: group access denied' });
  });
});
