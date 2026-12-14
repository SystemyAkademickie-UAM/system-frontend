/**
 * @file joinTokenDisplay.js
 * @description Czyste funkcje prezentacji tokenów QR: daty, czas względny, ostrzeżenie o bliskim wygaśnięciu.
 */

import {
  JOIN_TOKEN_EXPIRY_WARNING_MS,
  JOIN_TOKEN_STATUS,
  MINUTES_PER_DAY,
  MINUTES_PER_HOUR,
  MS_PER_MINUTE,
} from '../../../../constants/joinToken.constants.js';

const LOCALE_BY_LANGUAGE = { polish: 'pl-PL', english: 'en-GB' };

/** @param {string} language */
function resolveLocale(language) {
  return LOCALE_BY_LANGUAGE[language] ?? LOCALE_BY_LANGUAGE.polish;
}

/**
 * @param {string | Date} value
 * @param {string} language
 * @returns {string}
 */
export function formatAbsoluteDateTime(value, language) {
  return new Date(value).toLocaleString(resolveLocale(language));
}

/**
 * Czas względny („za 3 godz.”, „2 dni temu”).
 *
 * @param {string} iso
 * @param {number} nowMs
 * @param {string} language
 * @returns {string}
 */
export function formatRelativeTime(iso, nowMs, language) {
  const formatter = new Intl.RelativeTimeFormat(resolveLocale(language), { numeric: 'auto' });
  const diffMinutes = Math.round((new Date(iso).getTime() - nowMs) / MS_PER_MINUTE);
  const absMinutes = Math.abs(diffMinutes);
  if (absMinutes < MINUTES_PER_HOUR) {
    return formatter.format(diffMinutes, 'minute');
  }
  if (absMinutes < MINUTES_PER_DAY) {
    return formatter.format(Math.round(diffMinutes / MINUTES_PER_HOUR), 'hour');
  }
  return formatter.format(Math.round(diffMinutes / MINUTES_PER_DAY), 'day');
}

/**
 * @param {{ status?: string }} token
 * @returns {string}
 */
export function resolveTokenStatus(token) {
  return token.status ?? JOIN_TOKEN_STATUS.active;
}

/**
 * Skończony, aktywny token wygasający w ciągu godziny.
 *
 * @param {{ status?: string, neverExpires: boolean, expiresAt: string | null }} token
 * @param {number} nowMs
 * @returns {boolean}
 */
export function isExpiringSoon(token, nowMs) {
  if (token.neverExpires || !token.expiresAt || resolveTokenStatus(token) !== JOIN_TOKEN_STATUS.active) {
    return false;
  }
  const remainingMs = new Date(token.expiresAt).getTime() - nowMs;
  return remainingMs > 0 && remainingMs <= JOIN_TOKEN_EXPIRY_WARNING_MS;
}
