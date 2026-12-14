/**
 * @file joinByQr.api.js
 * @description Moduł komunikacji z API backendu: podgląd i potwierdzenie dołączenia do grupy z kodu QR (student).
 */

// === IMPORTY I KONFIGURACJA KLIENTA API ===
import { getJson, postJson } from './api-client.js';

/**
 * @typedef {'ready' | 'already_member' | 'enrolled' | 'expired' | 'revoked' | 'exhausted' | 'not_found'
 *   | 'not_student' | 'wrong_organization' | 'unauthorized' | 'rate_limited' | 'network_error' | 'error'} JoinCode
 */

/**
 * @typedef {Object} JoinPreviewGroup
 * @property {number} id - publiczny id grupy
 * @property {string} name
 * @property {string} lecturerName
 */

/**
 * @typedef {Object} JoinResult
 * @property {boolean} ok - `true` dla `ready`, `already_member`, `enrolled`
 * @property {JoinCode} code
 * @property {number} status
 * @property {JoinPreviewGroup} [group]
 * @property {string | null} [expiresAt] - ISO-8601; `null` = bez terminu
 * @property {number} [groupId] - publiczny id (po `enrolled`)
 * @property {number} [enrollmentId]
 */

const HTTP_UNAUTHORIZED = 401;
const HTTP_NOT_FOUND = 404;
const HTTP_TOO_MANY_REQUESTS = 429;

const SUCCESS_CODES = new Set(['ready', 'already_member', 'enrolled']);
const FAILURE_CODES = new Set(['expired', 'revoked', 'exhausted', 'not_found', 'not_student', 'wrong_organization']);

/**
 * Kod maszynowy z ciała odpowiedzi, a gdy go brak — z statusu HTTP.
 *
 * @param {{ ok: boolean, status: number, data: unknown }} response
 * @returns {JoinCode}
 */
function resolveJoinCode(response) {
  const bodyCode = typeof response.data === 'object' && response.data !== null
    ? /** @type {{ code?: unknown }} */ (response.data).code
    : undefined;
  if (typeof bodyCode === 'string') {
    if (response.ok && SUCCESS_CODES.has(bodyCode)) {
      return /** @type {JoinCode} */ (bodyCode);
    }
    if (!response.ok && FAILURE_CODES.has(bodyCode)) {
      return /** @type {JoinCode} */ (bodyCode);
    }
  }
  if (response.status === HTTP_UNAUTHORIZED) {
    return 'unauthorized';
  }
  if (response.status === HTTP_TOO_MANY_REQUESTS) {
    return 'rate_limited';
  }
  if (response.status === HTTP_NOT_FOUND) {
    return 'not_found';
  }
  return 'error';
}

/**
 * @param {{ ok: boolean, status: number, data: unknown }} response
 * @returns {JoinResult}
 */
function mapJoinResponse(response) {
  const code = resolveJoinCode(response);
  const body = /** @type {Record<string, unknown>} */ (
    typeof response.data === 'object' && response.data !== null ? response.data : {}
  );
  return {
    ok: SUCCESS_CODES.has(code),
    code,
    status: response.status,
    group: /** @type {JoinPreviewGroup | undefined} */ (body.group),
    expiresAt: /** @type {string | null | undefined} */ (body.expiresAt),
    groupId: /** @type {number | undefined} */ (body.groupId),
    enrollmentId: /** @type {number | undefined} */ (body.enrollmentId),
  };
}

const NETWORK_ERROR_RESULT = { ok: false, code: /** @type {JoinCode} */ ('network_error'), status: 0 };

/**
 * Podgląd tokenu (wymaga sesji). GET /join/:token
 *
 * @param {string} token
 * @returns {Promise<JoinResult>}
 */
export async function fetchJoinPreview(token) {
  try {
    return mapJoinResponse(await getJson(`/join/${encodeURIComponent(token)}`, { includeBrowserId: true }));
  } catch {
    return NETWORK_ERROR_RESULT;
  }
}

/**
 * Potwierdza dołączenie (student). POST /join/:token
 *
 * @param {string} token
 * @returns {Promise<JoinResult>}
 */
export async function confirmJoin(token) {
  try {
    return mapJoinResponse(await postJson(`/join/${encodeURIComponent(token)}`, {}, { includeBrowserId: true }));
  } catch {
    return NETWORK_ERROR_RESULT;
  }
}
