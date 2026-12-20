/**
 * @file ranking.api.js
 * @description Moduł komunikacji z API backendu dla systemu rankingów i wyścigów grupy.
 */

import { deleteJson, getJson, patchJson, postJson } from './api-client.js';
import { extractApiError } from './apiErrors.js';

/**
 * @param {string | number} groupId
 */
export async function fetchGroupRankingsOverview(groupId) {
  const result = await getJson(`/groups/${encodeURIComponent(String(groupId))}/rankings`);
  if (!result.ok || !result.data || typeof result.data !== 'object') {
    return { ok: false, data: null, error: extractApiError(result.data) || 'Nie udało się pobrać rankingów.' };
  }
  return { ok: true, data: result.data };
}

/**
 * @param {string | number} groupId
 * @param {{ page?: number, limit?: number }} [params]
 */
export async function fetchGroupRankingsHistory(groupId, { page = 1, limit = 10 } = {}) {
  const qs = new URLSearchParams({ page: String(page), limit: String(limit) }).toString();
  const result = await getJson(`/groups/${encodeURIComponent(String(groupId))}/rankings/history?${qs}`);
  if (!result.ok || !result.data || typeof result.data !== 'object') {
    return { ok: false, data: null, error: extractApiError(result.data) || 'Nie udało się pobrać historii rankingów.' };
  }
  return { ok: true, data: result.data };
}

/**
 * @param {string | number} groupId
 * @param {string | number} raceId
 * @param {{ page?: number, limit?: number }} [params]
 */
export async function fetchRankingRaceLeaderboard(groupId, raceId, { page = 1, limit = 10 } = {}) {
  const qs = new URLSearchParams({ page: String(page), limit: String(limit) }).toString();
  const result = await getJson(
    `/groups/${encodeURIComponent(String(groupId))}/rankings/${encodeURIComponent(String(raceId))}/leaderboard?${qs}`,
  );
  if (!result.ok || !result.data || typeof result.data !== 'object') {
    return { ok: false, data: null, error: extractApiError(result.data) || 'Nie udało się pobrać tabeli rankingu.' };
  }
  return { ok: true, data: result.data };
}

/**
 * @param {string | number} groupId
 */
export async function fetchRankingRewardOptions(groupId) {
  const result = await getJson(`/groups/${encodeURIComponent(String(groupId))}/rankings/reward-options`);
  if (!result.ok || !result.data || typeof result.data !== 'object') {
    return { ok: false, data: null, error: extractApiError(result.data) || 'Nie udało się pobrać rang i przedmiotów.' };
  }
  return { ok: true, data: result.data };
}

/**
 * @param {string | number} groupId
 * @param {Record<string, unknown>} payload
 */
export async function createRankingRace(groupId, payload) {
  const result = await postJson(`/groups/${encodeURIComponent(String(groupId))}/rankings`, payload);
  if (!result.ok) {
    return { ok: false, data: null, error: extractApiError(result.data) || 'Nie udało się utworzyć wyścigu.' };
  }
  return { ok: true, data: result.data };
}

/**
 * @param {string | number} groupId
 * @param {string | number} raceId
 * @param {Record<string, unknown>} payload
 */
export async function updateRankingRace(groupId, raceId, payload) {
  const result = await patchJson(
    `/groups/${encodeURIComponent(String(groupId))}/rankings/${encodeURIComponent(String(raceId))}`,
    payload,
  );
  if (!result.ok) {
    return { ok: false, data: null, error: extractApiError(result.data) || 'Nie udało się zapisać zmian w wyścigu.' };
  }
  return { ok: true, data: result.data };
}

/**
 * @param {string | number} groupId
 * @param {string | number} raceId
 */
export async function deleteRankingRace(groupId, raceId) {
  const result = await deleteJson(
    `/groups/${encodeURIComponent(String(groupId))}/rankings/${encodeURIComponent(String(raceId))}`,
  );
  if (!result.ok) {
    return { ok: false, error: extractApiError(result.data) || 'Nie udało się usunąć wyścigu.' };
  }
  return { ok: true };
}

/**
 * @param {string | number} groupId
 * @param {string | number} raceId
 */
export async function startRankingRace(groupId, raceId) {
  const result = await postJson(
    `/groups/${encodeURIComponent(String(groupId))}/rankings/${encodeURIComponent(String(raceId))}/start`,
    {},
  );
  if (!result.ok) {
    return { ok: false, data: null, error: extractApiError(result.data) || 'Nie udało się uruchomić wyścigu.' };
  }
  return { ok: true, data: result.data };
}

/**
 * @param {string | number} groupId
 * @param {string | number} raceId
 * @param {boolean} awardRewards
 */
export async function finishRankingRace(groupId, raceId, awardRewards) {
  const result = await postJson(
    `/groups/${encodeURIComponent(String(groupId))}/rankings/${encodeURIComponent(String(raceId))}/finish`,
    { awardRewards: Boolean(awardRewards) },
  );
  if (!result.ok) {
    return { ok: false, data: null, error: extractApiError(result.data) || 'Nie udało się zakończyć wyścigu.' };
  }
  return { ok: true, data: result.data };
}
