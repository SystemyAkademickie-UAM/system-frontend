/**
 * @file formatStorageSize.js
 * @description Human readable byte sizes for storage usage ("42 MB", "420 KB") in the UI language.
 */

import { BYTES_PER_KILOBYTE, BYTES_PER_MEGABYTE } from '../../constants/driveUpload.constants.js';

const LOCALE_BY_LANGUAGE = { polish: 'pl-PL', english: 'en-US' };
const MAX_FRACTION_DIGITS = 1;
const ZERO_BYTES_LABEL = '0 B';

function formatNumber(value, language) {
  const locale = LOCALE_BY_LANGUAGE[language] ?? LOCALE_BY_LANGUAGE.english;
  return value.toLocaleString(locale, { maximumFractionDigits: MAX_FRACTION_DIGITS });
}

/**
 * Megabytes as a bare number ("42", "3,1"), for sentences such as "X of Y MB".
 * @param {number} bytes
 * @param {'polish' | 'english'} language
 * @returns {string}
 */
export function formatMegabytesNumber(bytes, language) {
  return formatNumber(bytes / BYTES_PER_MEGABYTE, language);
}

/**
 * Size with the most suitable unit: B, KB or MB ("3,1 MB", "420 KB").
 * @param {number} bytes
 * @param {'polish' | 'english'} language
 * @returns {string}
 */
export function formatStorageSize(bytes, language) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
    return ZERO_BYTES_LABEL;
  }
  if (bytes >= BYTES_PER_MEGABYTE) {
    return `${formatMegabytesNumber(bytes, language)} MB`;
  }
  if (bytes >= BYTES_PER_KILOBYTE) {
    return `${formatNumber(Math.round(bytes / BYTES_PER_KILOBYTE), language)} KB`;
  }
  return `${bytes} B`;
}
