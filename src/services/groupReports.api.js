/**
 * @file groupReports.api.js
 * @description Pobieranie plików raportów grupy (CSV / JSON / XML / PDF) z API backendu.
 * Jedna funkcja `downloadReport` obsługuje wszystkie pięć typów raportów.
 */

// === IMPORTY I KONFIGURACJA KLIENTA API ===
import { REPORT_TYPE, buildReportFilename } from '../utils/reportFilename.js';
import { buildFullUrl } from './api-client.js';
import { describeReportHttpError } from './groupGamificationReport.api.js';

export const REPORT_FORMAT = Object.freeze({
  csv: 'csv',
  json: 'json',
  xml: 'xml',
  pdf: 'pdf',
});

const ZIP_EXTENSION = 'zip';
const PDF_CONTENT_TYPE = 'application/pdf';

const HTTP_PAYLOAD_TOO_LARGE = 413;
const DOWNLOAD_QUERY_FLAG = '1';

const REPORT_PATH_BUILDERS = {
  [REPORT_TYPE.gamification]: (groupId) => `/groups/${groupId}/reports/gamification`,
  [REPORT_TYPE.shop]: (groupId) => `/groups/${groupId}/reports/shop`,
  [REPORT_TYPE.completions]: (groupId) => `/groups/${groupId}/reports/group`,
  [REPORT_TYPE.stage]: (groupId, params) => `/groups/${groupId}/reports/stage/${params.stageId}`,
  [REPORT_TYPE.participant]: (groupId, params) => `/groups/${groupId}/reports/student/${params.accountId}`,
};

const MISSING_PARAM_BY_TYPE = {
  [REPORT_TYPE.stage]: 'stageId',
  [REPORT_TYPE.participant]: 'accountId',
};

/**
 * @param {string | null} contentDisposition
 * @returns {string | null} file name, preferring RFC 8187 `filename*`
 */
export function parseAttachmentFilename(contentDisposition) {
  if (!contentDisposition) {
    return null;
  }

  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }

  const match = /filename="?([^";]+)"?/i.exec(contentDisposition);
  return match?.[1] ?? null;
}

function buildReportRequestUrl({ groupId, type, format, lang, params }) {
  const buildPath = REPORT_PATH_BUILDERS[type];
  if (!buildPath) {
    throw new Error(`Unknown report type: ${type}`);
  }
  const missingParam = MISSING_PARAM_BY_TYPE[type];
  if (missingParam && (params[missingParam] === undefined || params[missingParam] === null)) {
    throw new Error(`Missing report parameter: ${missingParam}`);
  }

  const query = new URLSearchParams({ format, lang, download: DOWNLOAD_QUERY_FLAG });
  if (type === REPORT_TYPE.shop && params.detail) {
    query.set('detail', '1');
  }
  if (type === REPORT_TYPE.gamification) {
    ['rankId', 'stageId', 'q'].forEach((key) => {
      const value = params[key];
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value));
      }
    });
    if (params.onlyIncomplete) {
      query.set('onlyIncomplete', '1');
    }
  }
  return `${buildPath(encodeURIComponent(String(groupId)), params)}?${query.toString()}`;
}

async function readErrorMessage(response) {
  if (response.status === HTTP_PAYLOAD_TOO_LARGE) {
    return describeReportHttpError(response.status);
  }

  const text = await response.text();
  try {
    const data = JSON.parse(text);
    if (typeof data?.message === 'string' && data.message.trim()) {
      return data.message;
    }
  } catch {
    if (text.trim()) {
      return text.trim();
    }
  }
  return describeReportHttpError(response.status);
}

/**
 * GET /groups/:groupId/reports/<path>?format=…&lang=…&download=1[…] and saves the file in the browser.
 * The file name comes from `Content-Disposition`; when it is unreadable it is rebuilt with the backend rule.
 *
 * @param {{
 *   groupId: string | number,
 *   type: 'gamification' | 'shop' | 'completions' | 'stage' | 'participant',
 *   format: 'csv' | 'json' | 'xml' | 'pdf',
 *   lang: 'pl' | 'en',
 *   params?: { stageId?: number | string, accountId?: number | string, detail?: boolean, rankId?: string, onlyIncomplete?: boolean, q?: string },
 *   nameHints?: { groupName?: string, generatedAt?: string | Date, stageName?: string, nickname?: string, surname?: string },
 * }} request `params` select the report and (PDF only) filters; `nameHints` only feed the fallback file name
 * @returns {Promise<{ filename: string }>}
 */
export async function downloadReport({ groupId, type, format, lang, params = {}, nameHints = {} }) {
  const url = buildReportRequestUrl({ groupId, type, format, lang, params });
  const response = await fetch(buildFullUrl(url), { method: 'GET', credentials: 'include' });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const blob = await response.blob();
  const filename = resolveReportFilename({
    contentDisposition: response.headers.get('Content-Disposition'),
    groupId,
    type,
    format,
    lang,
    params,
    nameHints,
  });

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);

  return { filename };
}

function resolveReportFilename({ contentDisposition, groupId, type, format, lang, params, nameHints }) {
  const fallbackExtension = type === REPORT_TYPE.gamification && format === REPORT_FORMAT.csv
    ? ZIP_EXTENSION
    : format;
  return parseAttachmentFilename(contentDisposition)
    ?? buildReportFilename({
      lang,
      type,
      groupName: nameHints.groupName ?? '',
      groupId,
      generatedAt: nameHints.generatedAt ?? new Date(),
      extension: fallbackExtension,
      extra: {
        stageName: nameHints.stageName,
        stageId: params.stageId,
        nickname: nameHints.nickname,
        surname: nameHints.surname,
        participantId: params.accountId,
      },
    });
}

/**
 * Same URL as `downloadReport`, but returns the PDF blob for in-page printing.
 *
 * @param {{
 *   groupId: string | number,
 *   type: 'gamification' | 'shop' | 'completions' | 'stage' | 'participant',
 *   lang: 'pl' | 'en',
 *   params?: { stageId?: number | string, accountId?: number | string, detail?: boolean, rankId?: string, onlyIncomplete?: boolean, q?: string },
 *   nameHints?: { groupName?: string, generatedAt?: string | Date, stageName?: string, nickname?: string, surname?: string },
 * }} request
 * @returns {Promise<{ blob: Blob, filename: string }>}
 */
export async function fetchReportPdfBlob({ groupId, type, lang, params = {}, nameHints = {} }) {
  const url = buildReportRequestUrl({
    groupId,
    type,
    format: REPORT_FORMAT.pdf,
    lang,
    params,
  });
  const response = await fetch(buildFullUrl(url), { method: 'GET', credentials: 'include' });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const rawBlob = await response.blob();
  const blob = rawBlob.type === PDF_CONTENT_TYPE
    ? rawBlob
    : new Blob([rawBlob], { type: PDF_CONTENT_TYPE });
  const filename = resolveReportFilename({
    contentDisposition: response.headers.get('Content-Disposition'),
    groupId,
    type,
    format: REPORT_FORMAT.pdf,
    lang,
    params,
    nameHints,
  });
  return { blob, filename };
}
