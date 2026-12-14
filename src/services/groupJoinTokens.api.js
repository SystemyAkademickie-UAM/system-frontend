/**
 * @file groupJoinTokens.api.js
 * @description Moduł komunikacji z API backendu: zarządzanie tokenami QR dołączania do grupy (prowadzący).
 * Identyfikator grupy w ścieżce jest publiczny (wewnętrzny + 100000).
 */

// === IMPORTY I KONFIGURACJA KLIENTA API ===
import { deleteJson, getJson, postJson } from './api-client.js';
import { extractApiError } from './apiErrors.js';

/**
 * @typedef {'active' | 'expired' | 'revoked' | 'exhausted'} JoinTokenStatus
 */

/**
 * @typedef {Object} JoinToken
 * @property {number} id
 * @property {string} token
 * @property {string | null} expiresAt - ISO-8601; `null` = nigdy nie wygasa
 * @property {boolean} neverExpires
 * @property {number | null} maxUses
 * @property {number} useCount
 * @property {string | null} label
 * @property {string} createdAt - ISO-8601
 * @property {JoinTokenStatus} [status] - tylko na liście
 */

/**
 * @typedef {Object} CreateJoinTokenInput
 * @property {number | null} [ttlMinutes] - pominięte = 1440; `null` = bez terminu; 5…525600
 * @property {number | null} [maxUses]
 * @property {string} [label]
 */

/**
 * @typedef {Object} JoinTokenResult
 * @property {boolean} ok
 * @property {number} status
 * @property {string} [error]
 */

/**
 * Pobiera tokeny QR grupy (najnowsze pierwsze).
 * GET /groups/:groupId/join-tokens
 *
 * @param {string | number} groupId
 * @returns {Promise<JoinTokenResult & { tokens: JoinToken[] }>}
 */
export async function listJoinTokens(groupId) {
  const result = await getJson(`/groups/${groupId}/join-tokens`, { includeBrowserId: true });
  if (!result.ok) {
    return { ok: false, status: result.status, tokens: [], error: extractApiError(result.data) };
  }
  const tokens = Array.isArray(result.data) ? /** @type {JoinToken[]} */ (result.data) : [];
  return { ok: true, status: result.status, tokens };
}

/**
 * Tworzy token QR.
 * POST /groups/:groupId/join-tokens
 *
 * @param {string | number} groupId
 * @param {CreateJoinTokenInput} input
 * @returns {Promise<JoinTokenResult & { token?: JoinToken }>}
 */
export async function createJoinToken(groupId, input) {
  const result = await postJson(`/groups/${groupId}/join-tokens`, input, { includeBrowserId: true });
  if (!result.ok) {
    return { ok: false, status: result.status, error: extractApiError(result.data) };
  }
  return { ok: true, status: result.status, token: /** @type {JoinToken} */ (result.data) };
}

/**
 * Unieważnia token (idempotentnie).
 * DELETE /groups/:groupId/join-tokens/:tokenId
 *
 * @param {string | number} groupId
 * @param {number} tokenId
 * @returns {Promise<JoinTokenResult>}
 */
export async function revokeJoinToken(groupId, tokenId) {
  const result = await deleteJson(`/groups/${groupId}/join-tokens/${tokenId}`, { includeBrowserId: true });
  if (!result.ok) {
    return { ok: false, status: result.status, error: extractApiError(result.data) };
  }
  return { ok: true, status: result.status };
}
