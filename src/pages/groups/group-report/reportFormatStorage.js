/**
 * @file reportFormatStorage.js
 * @description Zapamiętany w localStorage ostatnio wybrany format pobierania raportu (wspólny dla centrum raportów i strony raportu).
 */

import { REPORT_FORMAT } from '../../../services/groupReports.api.js';

export const REPORT_FORMAT_STORAGE_KEY = 'maq-reports:last-format';

const KNOWN_FORMATS = new Set(Object.values(REPORT_FORMAT));

/**
 * @param {string} fallbackFormat used when nothing valid is stored (or storage is unavailable)
 * @returns {string}
 */
export function readLastReportFormat(fallbackFormat) {
  try {
    const stored = window.localStorage.getItem(REPORT_FORMAT_STORAGE_KEY);
    return KNOWN_FORMATS.has(stored) ? stored : fallbackFormat;
  } catch {
    return fallbackFormat;
  }
}

/**
 * @param {string} format
 */
export function writeLastReportFormat(format) {
  try {
    window.localStorage.setItem(REPORT_FORMAT_STORAGE_KEY, format);
  } catch {
    // Storage may be blocked (private mode); the choice then only lives for this page view.
  }
}
