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

function toGroupCacheKey(groupId, includeNames = false) {
  const base = String(groupId ?? '').trim();
  return includeNames ? `${base}:named` : base;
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
  clientStatsCache.delete(toGroupCacheKey(groupId, false));
  clientStatsCache.delete(toGroupCacheKey(groupId, true));
}

/**
 * Pobiera zagregowane statystyki grupy (`GET /groups/:groupId/statistics`).
 * Wykorzystuje krótki cache po stronie klienta oraz deduplikację równoległych żądań.
 *
 * @param {string | number} groupId
 * @param {{ forceRefresh?: boolean, includeNames?: boolean, nowMs?: number }} [options]
 * @returns {Promise<{ ok: boolean, status: number, stats: object | null, error?: string }>}
 */
export async function fetchGroupStatistics(groupId, options = {}) {
  const baseKey = toGroupCacheKey(groupId, false);
  if (!baseKey) {
    return { ok: false, status: 400, stats: null, error: 'Missing groupId' };
  }

  const includeNames = Boolean(options.includeNames);
  const key = toGroupCacheKey(groupId, includeNames);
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

  const params = new URLSearchParams();
  if (forceRefresh) {
    params.set('refresh', '1');
  }
  if (includeNames) {
    params.set('includeNames', 'true');
  }
  const queryString = params.toString();
  const querySuffix = queryString ? `?${queryString}` : '';
  const resourcePath = `/groups/${encodeURIComponent(baseKey)}/statistics${querySuffix}`;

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
