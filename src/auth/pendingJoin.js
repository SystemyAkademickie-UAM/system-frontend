/**
 * @file pendingJoin.js
 * @description Token dołączania z kodu QR zapamiętany w sessionStorage na czas logowania (SAML = pełne przeładowanie strony).
 * Odczyt akceptuje wyłącznie poprawny token i świeży wpis, więc zapisana wartość nie może posłużyć do open redirect ani XSS.
 */

import { JOIN_TOKEN_PATTERN, PENDING_JOIN_TTL_MS } from '../constants/joinToken.constants.js';
import { PENDING_JOIN_SESSION_KEY } from '../constants/browserId.constants.js';

/** @returns {Storage | null} */
function getSessionStorage() {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

/**
 * Zapisuje token oczekujący na zakończenie logowania.
 *
 * @param {string} token
 * @param {number} [nowMs]
 * @returns {boolean} `true`, gdy zapisano
 */
export function savePendingJoin(token, nowMs = Date.now()) {
  const storage = getSessionStorage();
  if (!storage || typeof token !== 'string' || !JOIN_TOKEN_PATTERN.test(token)) {
    return false;
  }
  try {
    storage.setItem(PENDING_JOIN_SESSION_KEY, JSON.stringify({ token, savedAt: nowMs }));
    return true;
  } catch {
    return false;
  }
}

/** Usuwa oczekujące dołączenie. */
export function clearPendingJoin() {
  try {
    getSessionStorage()?.removeItem(PENDING_JOIN_SESSION_KEY);
  } catch {
    // sessionStorage niedostępny — nic do usunięcia
  }
}

/**
 * Zwraca zapisany token albo `null` (brak, zły format, przeterminowany). Nieprawidłowy wpis jest usuwany.
 *
 * @param {number} [nowMs]
 * @returns {string | null}
 */
export function readPendingJoin(nowMs = Date.now()) {
  const storage = getSessionStorage();
  if (!storage) {
    return null;
  }
  let raw = null;
  try {
    raw = storage.getItem(PENDING_JOIN_SESSION_KEY);
  } catch {
    return null;
  }
  if (raw === null) {
    return null;
  }

  const entry = parsePendingEntry(raw);
  const isFresh = entry !== null && nowMs - entry.savedAt >= 0 && nowMs - entry.savedAt <= PENDING_JOIN_TTL_MS;
  if (!isFresh) {
    clearPendingJoin();
    return null;
  }
  return entry.token;
}

/**
 * @param {string} raw
 * @returns {{ token: string, savedAt: number } | null}
 */
function parsePendingEntry(raw) {
  try {
    const parsed = JSON.parse(raw);
    const isValid = parsed
      && typeof parsed.token === 'string'
      && JOIN_TOKEN_PATTERN.test(parsed.token)
      && Number.isFinite(parsed.savedAt);
    return isValid ? { token: parsed.token, savedAt: parsed.savedAt } : null;
  } catch {
    return null;
  }
}
