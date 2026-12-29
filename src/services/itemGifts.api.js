/**
 * @file itemGifts.api.js
 * @description Moduł komunikacji z API backendu dla prezentów przedmiotów (wysyłanie, lista do odbioru, odbiór).
 */

import { getJson, postJson } from './api-client.js';
import { extractApiError } from './apiErrors.js';

/**
 * Wysyła prezent przedmiotu do wybranej osoby studiującej (`POST /groups/:groupId/gifts`).
 *
 * @param {string | number} groupId
 * @param {{ studentAccountId: number, itemId: number, quantity?: number, message?: string | null }} payload
 */
export async function sendItemGift(groupId, payload) {
  const result = await postJson(`/groups/${encodeURIComponent(String(groupId))}/gifts`, payload);
  if (!result.ok) {
    return {
      ok: false,
      error: extractApiError(result.data, 'Nie udało się wysłać prezentu.'),
    };
  }
  return { ok: true, gift: result.data };
}

/**
 * Pobiera nieodebrane prezenty dla zalogowanej osoby studiującej (`GET /groups/:groupId/gifts/pending`).
 *
 * @param {string | number} groupId
 */
export async function fetchPendingItemGifts(groupId) {
  const result = await getJson(`/groups/${encodeURIComponent(String(groupId))}/gifts/pending`);
  if (!result.ok || !result.data || typeof result.data !== 'object') {
    return { ok: false, gifts: [], error: extractApiError(result.data) };
  }
  const gifts = Array.isArray(result.data.gifts) ? result.data.gifts : [];
  return { ok: true, gifts };
}

/**
 * Odbiera prezent i dodaje przedmiot do ekwipunku (`POST /groups/:groupId/gifts/:giftId/claim`).
 *
 * @param {string | number} groupId
 * @param {string | number} giftId
 */
export async function claimItemGift(groupId, giftId) {
  const result = await postJson(
    `/groups/${encodeURIComponent(String(groupId))}/gifts/${encodeURIComponent(String(giftId))}/claim`,
    {},
  );
  if (!result.ok) {
    return {
      ok: false,
      error: extractApiError(result.data, 'Nie udało się odebrać prezentu.'),
    };
  }
  return { ok: true, claim: result.data };
}

/**
 * Pobiera historię wysłanych prezentów w grupie (`GET /groups/:groupId/gifts/sent`).
 *
 * @param {string | number} groupId
 */
export async function fetchSentItemGifts(groupId) {
  const result = await getJson(`/groups/${encodeURIComponent(String(groupId))}/gifts/sent`);
  if (!result.ok || !result.data || typeof result.data !== 'object') {
    return { ok: false, gifts: [], error: extractApiError(result.data) };
  }
  const gifts = Array.isArray(result.data.gifts) ? result.data.gifts : [];
  return { ok: true, gifts };
}
