/**
 * @file groupGamificationReport.api.js
 * @description Klient API raportów całej grupy (gamifikacja i sklep) w formacie JSON.
 * Pobieranie plików (CSV / JSON / XML / PDF) obsługuje `downloadReport` z `groupReports.api.js`.
 */

import { getJson } from './api-client.js';
import { READLANGUAGECOOKIE } from '../utils/LANGUAGECOOKIE.js';

const HTTP_BAD_REQUEST = 400;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;
const HTTP_PAYLOAD_TOO_LARGE = 413;
const HTTP_SERVER_ERROR_MIN = 500;
const NETWORK_ERROR_STATUS = 0;

const REPORTERRORBADREQUEST__TEXTLABEL = {
  polish: 'Nieprawidłowe żądanie raportu.',
  english: 'Invalid report request.',
};

const REPORTERRORFORBIDDEN__TEXTLABEL = {
  polish: 'Brak uprawnień do raportu tej grupy.',
  english: 'You do not have access to this group report.',
};

const REPORTERRORNOTFOUND__TEXTLABEL = {
  polish: 'Nie znaleziono grupy.',
  english: 'Group not found.',
};

const REPORTERRORTOOLARGE__TEXTLABEL = {
  polish: 'Grupa ma zbyt wielu uczestników, aby wygenerować plik PDF. Pobierz raport jako CSV, JSON lub XML.',
  english: 'The group has too many participants for a PDF file. Download the report as CSV, JSON or XML instead.',
};

const REPORTERRORSERVER__TEXTLABEL = {
  polish: 'Błąd serwera podczas generowania raportu. Spróbuj ponownie później.',
  english: 'Server error while generating the report. Please try again later.',
};

const REPORTERRORGENERIC__TEXTLABEL = {
  polish: 'Nie udało się pobrać raportu.',
  english: 'Failed to load the report.',
};

const REPORTERRORMISSINGGROUP__TEXTLABEL = {
  polish: 'Brak identyfikatora grupy.',
  english: 'Missing group id.',
};

/**
 * @param {number} status
 * @returns {string}
 */
export function describeReportHttpError(status) {
  const language = READLANGUAGECOOKIE();
  if (status === HTTP_BAD_REQUEST) return REPORTERRORBADREQUEST__TEXTLABEL[language];
  if (status === HTTP_FORBIDDEN) return REPORTERRORFORBIDDEN__TEXTLABEL[language];
  if (status === HTTP_NOT_FOUND) return REPORTERRORNOTFOUND__TEXTLABEL[language];
  if (status === HTTP_PAYLOAD_TOO_LARGE) return REPORTERRORTOOLARGE__TEXTLABEL[language];
  if (status >= HTTP_SERVER_ERROR_MIN) return REPORTERRORSERVER__TEXTLABEL[language];
  return REPORTERRORGENERIC__TEXTLABEL[language];
}

/**
 * @param {string} resourcePath
 * @param {string | number} groupId
 * @returns {Promise<{ ok: boolean, status: number, report: object | null, error?: string }>}
 */
async function fetchReportJson(resourcePath, groupId) {
  const key = String(groupId ?? '').trim();
  if (!key) {
    return {
      ok: false,
      status: HTTP_BAD_REQUEST,
      report: null,
      error: REPORTERRORMISSINGGROUP__TEXTLABEL[READLANGUAGECOOKIE()],
    };
  }

  try {
    const result = await getJson(resourcePath, { includeBrowserId: true });
    if (!result.ok || !result.data || typeof result.data !== 'object') {
      return { ok: false, status: result.status, report: null, error: describeReportHttpError(result.status) };
    }
    return { ok: true, status: result.status, report: result.data };
  } catch (error) {
    return {
      ok: false,
      status: NETWORK_ERROR_STATUS,
      report: null,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * GET /groups/:groupId/reports/gamification (JSON).
 *
 * @param {string | number} groupId
 * @returns {Promise<{ ok: boolean, status: number, report: object | null, error?: string }>}
 */
export function fetchGamificationReport(groupId) {
  return fetchReportJson(`/groups/${encodeURIComponent(String(groupId ?? '').trim())}/reports/gamification`, groupId);
}

/**
 * GET /groups/:groupId/reports/shop (JSON); `detail` adds the purchase log.
 *
 * @param {string | number} groupId
 * @param {{ detail?: boolean }} [options]
 * @returns {Promise<{ ok: boolean, status: number, report: object | null, error?: string }>}
 */
export function fetchShopReport(groupId, { detail = false } = {}) {
  const detailQuery = detail ? '?detail=1' : '';
  return fetchReportJson(
    `/groups/${encodeURIComponent(String(groupId ?? '').trim())}/reports/shop${detailQuery}`,
    groupId,
  );
}
