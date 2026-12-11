/**
 * @file groupStatistics.api.js
 * @description Moduł komunikacji z API backendu dla anonimowych statystyk grupy z cache i deduplikacją zapytań.
 */

import { getJson } from './api-client.js';

export const GROUP_STATS_CLIENT_CACHE_TTL_MS = 30_000;
export const GROUP_STATS_MANUAL_REFRESH_COOLDOWN_MS = 10_000;

/** @type {Map<string, { stats: object, fetchedAtMs: number }>} */
const clientStatsCache = new Map();

/** @type {Map<string, Promise<{ ok: boolean, status: number, stats: object | null, error?: string }>>} */
const inFlightRequests = new Map();

function toGroupCacheKey(groupId) {
  return String(groupId ?? '').trim();
}

/**
 * Unieważnia pamięć podręczną po stronie klienta dla wybranej grupy lub wszystkich grup.
 *
 * @param {string | number} [groupId]
 */
export function invalidateGroupStatisticsClientCache(groupId) {
  if (groupId == null || groupId === '') {
    clientStatsCache.clear();
    return;
  }
  clientStatsCache.delete(toGroupCacheKey(groupId));
}

/**
 * Pobiera zagregowane statystyki grupy (`GET /groups/:groupId/statistics`).
 * Wykorzystuje krótki cache po stronie klienta oraz deduplikację równoległych żądań.
 *
 * @param {string | number} groupId
 * @param {{ forceRefresh?: boolean, nowMs?: number }} [options]
 * @returns {Promise<{ ok: boolean, status: number, stats: object | null, error?: string }>}
 */
export async function fetchGroupStatistics(groupId, options = {}) {
  const key = toGroupCacheKey(groupId);
  if (!key) {
    return { ok: false, status: 400, stats: null, error: 'Missing groupId' };
  }

  const forceRefresh = Boolean(options.forceRefresh);
  const nowMs = options.nowMs ?? Date.now();
  const cached = clientStatsCache.get(key);

  if (!forceRefresh && cached && nowMs - cached.fetchedAtMs < GROUP_STATS_CLIENT_CACHE_TTL_MS) {
    return { ok: true, status: 200, stats: cached.stats };
  }

  const activeRequest = inFlightRequests.get(key);
  if (activeRequest && !forceRefresh) {
    return activeRequest;
  }

  const querySuffix = forceRefresh ? '?refresh=1' : '';
  const resourcePath = `/groups/${encodeURIComponent(key)}/statistics${querySuffix}`;

  const requestPromise = (async () => {
    try {
      const result = await getJson(resourcePath);
      if (!result.ok || !result.data || typeof result.data !== 'object') {
        const message =
          typeof result.data === 'object' && result.data?.message
            ? String(result.data.message)
            : typeof result.data === 'string' && result.data.trim()
              ? result.data
              : `HTTP ${result.status}`;
        return { ok: false, status: result.status, stats: null, error: message };
      }

      clientStatsCache.set(key, {
        stats: result.data,
        fetchedAtMs: options.nowMs ?? Date.now(),
      });

      return { ok: true, status: result.status, stats: result.data };
    } catch (error) {
      return {
        ok: false,
        status: 0,
        stats: null,
        error: error instanceof Error ? error.message : String(error),
      };
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, requestPromise);
  return requestPromise;
}
