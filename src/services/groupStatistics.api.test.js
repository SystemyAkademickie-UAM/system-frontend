import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiClient from './api-client.js';
import {
  fetchGroupStatistics,
  invalidateGroupStatisticsClientCache,
} from './groupStatistics.api.js';

const SAMPLE_STATS = {
  groupId: 100001,
  generatedAt: '2026-12-10T21:00:00.000Z',
  cacheTtlSeconds: 60,
  members: { enrolledStudents: 15, activeLast7Days: 10, activeLast30Days: 14, postsPublished: 2 },
};

describe('groupStatistics.api', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    invalidateGroupStatisticsClientCache();
  });

  it('serves repeated calls within 30s TTL from client cache using a single request', async () => {
    const spy = vi.spyOn(apiClient, 'getJson').mockResolvedValue({
      ok: true,
      status: 200,
      data: SAMPLE_STATS,
    });

    const first = await fetchGroupStatistics('100001', { nowMs: 1_000 });
    const second = await fetchGroupStatistics('100001', { nowMs: 20_000 });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(second.stats).toEqual(SAMPLE_STATS);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('/groups/100001/statistics');
  });

  it('deduplicates concurrent in-flight requests for the same group', async () => {
    let resolveFetch;
    const spy = vi.spyOn(apiClient, 'getJson').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const p1 = fetchGroupStatistics('100002', { nowMs: 1_000 });
    const p2 = fetchGroupStatistics('100002', { nowMs: 1_000 });
    expect(spy).toHaveBeenCalledTimes(1);

    resolveFetch({ ok: true, status: 200, data: { ...SAMPLE_STATS, groupId: 100002 } });
    const [r1, r2] = await Promise.all([p1, p2]);

    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(r1.stats.groupId).toBe(100002);
    expect(r2.stats.groupId).toBe(100002);
  });

  it('appends ?refresh=1 when forceRefresh is true and bypasses client cache', async () => {
    const spy = vi
      .spyOn(apiClient, 'getJson')
      .mockResolvedValueOnce({ ok: true, status: 200, data: { ...SAMPLE_STATS, groupId: 100003 } })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        data: { ...SAMPLE_STATS, groupId: 100003, members: { enrolledStudents: 18 } },
      });

    await fetchGroupStatistics('100003', { nowMs: 1_000 });
    const refreshed = await fetchGroupStatistics('100003', { forceRefresh: true, nowMs: 2_000 });

    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenLastCalledWith('/groups/100003/statistics?refresh=1');
    expect(refreshed.stats.members.enrolledStudents).toBe(18);
  });

  it('forces a fresh fetch after invalidateGroupStatisticsClientCache', async () => {
    const spy = vi
      .spyOn(apiClient, 'getJson')
      .mockResolvedValueOnce({ ok: true, status: 200, data: SAMPLE_STATS })
      .mockResolvedValueOnce({ ok: true, status: 200, data: { ...SAMPLE_STATS, cacheTtlSeconds: 90 } });

    await fetchGroupStatistics('100001', { nowMs: 1_000 });
    invalidateGroupStatisticsClientCache('100001');
    const afterInvalidation = await fetchGroupStatistics('100001', { nowMs: 2_000 });

    expect(spy).toHaveBeenCalledTimes(2);
    expect(afterInvalidation.stats.cacheTtlSeconds).toBe(90);
  });
});
