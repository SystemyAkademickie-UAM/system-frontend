/**
 * @file joinTokenLifetime.js
 * @description Czysta logika formularza ważności tokenu QR: tryby, walidacja własnego czasu, data wygaśnięcia.
 */

import {
  JOIN_TOKEN_TTL_72H_MINUTES,
  JOIN_TOKEN_TTL_DEFAULT_MINUTES,
  JOIN_TOKEN_TTL_MAX_MINUTES,
  JOIN_TOKEN_TTL_MIN_MINUTES,
  MINUTES_PER_DAY,
  MINUTES_PER_HOUR,
  MS_PER_MINUTE,
} from '../../../../constants/joinToken.constants.js';

export const LIFETIME_MODE = {
  hours24: 'hours24',
  hours72: 'hours72',
  custom: 'custom',
  never: 'never',
};

export const CUSTOM_UNIT = {
  minutes: 'minutes',
  hours: 'hours',
  days: 'days',
};

export const LIFETIME_ERROR = {
  invalid: 'invalid',
  tooShort: 'tooShort',
  tooLong: 'tooLong',
};

const MINUTES_PER_UNIT = {
  [CUSTOM_UNIT.minutes]: 1,
  [CUSTOM_UNIT.hours]: MINUTES_PER_HOUR,
  [CUSTOM_UNIT.days]: MINUTES_PER_DAY,
};

/**
 * @param {string} value
 * @param {string} unit
 * @returns {{ ok: true, minutes: number } | { ok: false, error: string }}
 */
export function parseCustomLifetime(value, unit) {
  const amount = Number(String(value).trim());
  const unitMinutes = MINUTES_PER_UNIT[unit];
  if (String(value).trim() === '' || !Number.isFinite(amount) || amount <= 0 || !unitMinutes) {
    return { ok: false, error: LIFETIME_ERROR.invalid };
  }
  const minutes = amount * unitMinutes;
  if (!Number.isInteger(minutes)) {
    return { ok: false, error: LIFETIME_ERROR.invalid };
  }
  if (minutes < JOIN_TOKEN_TTL_MIN_MINUTES) {
    return { ok: false, error: LIFETIME_ERROR.tooShort };
  }
  if (minutes > JOIN_TOKEN_TTL_MAX_MINUTES) {
    return { ok: false, error: LIFETIME_ERROR.tooLong };
  }
  return { ok: true, minutes };
}

/**
 * Zamienia wybór formularza na `ttlMinutes` wysyłane do API (`null` = bez terminu).
 *
 * @param {{ mode: string, customValue: string, customUnit: string }} selection
 * @returns {{ ok: true, ttlMinutes: number | null } | { ok: false, error: string }}
 */
export function resolveTtlMinutes({ mode, customValue, customUnit }) {
  if (mode === LIFETIME_MODE.never) {
    return { ok: true, ttlMinutes: null };
  }
  if (mode === LIFETIME_MODE.hours72) {
    return { ok: true, ttlMinutes: JOIN_TOKEN_TTL_72H_MINUTES };
  }
  if (mode === LIFETIME_MODE.custom) {
    const parsed = parseCustomLifetime(customValue, customUnit);
    return parsed.ok ? { ok: true, ttlMinutes: parsed.minutes } : parsed;
  }
  return { ok: true, ttlMinutes: JOIN_TOKEN_TTL_DEFAULT_MINUTES };
}

/**
 * @param {number} ttlMinutes
 * @param {number} nowMs
 * @returns {Date}
 */
export function computeExpiryDate(ttlMinutes, nowMs) {
  return new Date(nowMs + ttlMinutes * MS_PER_MINUTE);
}
