/**
 * @file groupCodeRows.js
 * @description Czyste funkcje jednej tabeli kodów grupy: łączenie zwykłych kodów dostępu i tokenów QR w wiersze, status, ważność, użycia, wyszukiwanie.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { JOIN_TOKEN_STATUS } from '../../../constants/joinToken.constants.js';
import { resolveTokenStatus } from './qr/joinTokenDisplay.js';

// === STAŁE I ETYKIETY JĘZYKOWE ===
/** Rodzaj wiersza: zwykły kod dostępu albo token QR (dwa osobne backendy). */
export const CODE_ROW_KIND = {
  code: 'code',
  qr: 'qr',
};

/** Status zwykłego kodu wyłączonego (`isActive === false`); aktywny używa `JOIN_TOKEN_STATUS.active`. */
export const CODE_STATUS_INACTIVE = 'inactive';

const QR_SEARCH_KEYWORD = 'qr';
const NO_EXPIRY_LABEL = 'Brak';

export const QRNOLABEL__TEXTLABEL = { polish: 'Kod QR', english: 'QR code' };

// === GŁÓWNE FUNKCJE ===
/**
 * Łączy oba rodzaje kodów w jedną listę. Przestrzenie identyfikatorów się nakładają,
 * więc `rowId` ma prefiks rodzaju. Kolejność: zwykłe kody (jak z API), potem tokeny QR (jak z API).
 *
 * @param {Object[]} codes - kody z `GET /groups/:id/enrollment-codes`
 * @param {Object[]} tokens - tokeny z `GET /groups/:id/join-tokens`
 * @returns {{ rowId: string, kind: 'code' | 'qr', source: Object }[]}
 */
export function buildGroupCodeRows(codes, tokens) {
  return [
    ...codes.map((source) => ({ rowId: `${CODE_ROW_KIND.code}:${source.id}`, kind: CODE_ROW_KIND.code, source })),
    ...tokens.map((source) => ({ rowId: `${CODE_ROW_KIND.qr}:${source.id}`, kind: CODE_ROW_KIND.qr, source })),
  ];
}

/** @param {{ kind: string }} row */
export function isQrRow(row) {
  return row.kind === CODE_ROW_KIND.qr;
}

/**
 * @param {{ kind: string, source: Object }} row
 * @returns {string} `JOIN_TOKEN_STATUS.*` albo `CODE_STATUS_INACTIVE` (tylko zwykły, wyłączony kod)
 */
export function resolveRowStatus(row) {
  if (isQrRow(row)) {
    return resolveTokenStatus(row.source);
  }
  return row.source.isActive ? JOIN_TOKEN_STATUS.active : CODE_STATUS_INACTIVE;
}

/** @param {{ kind: string, source: Object }} row */
export function isRowActive(row) {
  return resolveRowStatus(row) === JOIN_TOKEN_STATUS.active;
}

/**
 * Tekst główny wiersza: kod albo etykieta tokenu QR (z zastępczym „Kod QR”).
 *
 * @param {{ kind: string, source: Object }} row
 * @param {'polish' | 'english'} language
 * @returns {string}
 */
export function resolveRowTitle(row, language) {
  if (isQrRow(row)) {
    return row.source.label || QRNOLABEL__TEXTLABEL[language];
  }
  return String(row.source.code ?? '');
}

/**
 * Akcesor sortowania po ważności: znacznik czasu; brak terminu (zwykły „Brak”, token bezterminowy) sortuje się na końcu.
 *
 * @param {{ kind: string, source: Object }} row
 * @returns {number | null}
 */
export function resolveRowExpiryTimestamp(row) {
  const { source } = row;
  if (source.neverExpires || source.expiresAt == null || source.expiresAt === '') {
    return null;
  }
  const timestamp = new Date(source.expiresAt).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

/**
 * Wygaśnięcie zwykłego kodu jako tekst (`Brak`, gdy bez terminu).
 *
 * @param {string | null | undefined} value
 * @returns {string}
 */
export function formatCodeExpiry(value) {
  if (value == null || value === '') {
    return NO_EXPIRY_LABEL;
  }
  return new Date(value).toLocaleString('pl-PL');
}

/**
 * @param {{ source: { useCount: number, maxUses: number | null } }} row
 * @returns {string} `n / max` albo `n / ∞`
 */
export function formatRowUses(row) {
  return `${row.source.useCount} / ${row.source.maxUses ?? '∞'}`;
}

/**
 * @param {{ source: { useCount: number } }} row
 * @returns {number}
 */
export function resolveRowUseCount(row) {
  return row.source.useCount;
}

/**
 * Wyszukiwanie bez rozróżniania wielkości liter. Zwykły kod: po tekście kodu.
 * Token QR: po etykiecie, zastępczym „Kod QR” i słowie „qr”.
 *
 * @param {{ kind: string, source: Object }} row
 * @param {string} query - fraza (przycięta w DataTable; tu dla pewności ponownie)
 * @param {'polish' | 'english'} language
 * @returns {boolean}
 */
export function matchesSearch(row, query, language) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) {
    return true;
  }
  if (!isQrRow(row)) {
    return String(row.source.code ?? '').toLowerCase().includes(normalizedQuery);
  }
  return [row.source.label, QRNOLABEL__TEXTLABEL[language], QR_SEARCH_KEYWORD]
    .some((text) => String(text ?? '').toLowerCase().includes(normalizedQuery));
}
