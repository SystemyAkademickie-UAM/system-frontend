/**
 * @file joinToken.constants.js
 * @description Stałe modułu dołączania do grupy przez kod QR (zgodne z backendem `join-token-constants.ts`).
 */

// === TOKEN W ŚCIEŻCE ===
/** Dozwolony kształt tokenu w ścieżce `/join/:token` (zgodny z backendem). */
export const JOIN_TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,128}$/;

// === WAŻNOŚĆ TOKENU (minuty) ===
export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 1440;
export const MS_PER_MINUTE = 60_000;
export const MS_PER_HOUR = 3_600_000;

export const JOIN_TOKEN_TTL_DEFAULT_MINUTES = 1440;
export const JOIN_TOKEN_TTL_72H_MINUTES = 4320;
export const JOIN_TOKEN_TTL_MIN_MINUTES = 5;
export const JOIN_TOKEN_TTL_MAX_MINUTES = 525_600;

/** Maksymalna liczba aktywnych tokenów na grupę (backend zwraca 409 po przekroczeniu). */
export const JOIN_TOKEN_MAX_ACTIVE_PER_GROUP = 20;
export const JOIN_TOKEN_LABEL_MAX_LENGTH = 100;

/** Ostrzeżenie, gdy skończony token wygasa w ciągu godziny. */
export const JOIN_TOKEN_EXPIRY_WARNING_MS = MS_PER_HOUR;

// === STATUSY TOKENU ===
export const JOIN_TOKEN_STATUS = {
  active: 'active',
  expired: 'expired',
  revoked: 'revoked',
  exhausted: 'exhausted',
};

// === KOD QR ===
export const QR_ERROR_CORRECTION_LEVEL = 'M';
export const QR_QUIET_ZONE_MODULES = 4;
export const QR_PNG_MIN_SIZE_PX = 1024;
export const QR_SCREEN_SIZE_PX = 320;
export const QR_DARK_COLOR = '#000000';
export const QR_LIGHT_COLOR = '#ffffff';

// === OCZEKUJĄCE DOŁĄCZENIE (sessionStorage) ===
export const PENDING_JOIN_TTL_MS = 30 * MS_PER_MINUTE;
