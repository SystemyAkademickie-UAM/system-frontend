/**
 * @file stageTemplate.api.js
 * @description API pobierania, podglądu i wgrywania szablonu CSV zaliczeń dla etapu.
 */

import { getOrCreateBrowserId } from '../auth/browserIdStorage.js';
import { getApiBaseUrl } from '../constants/api.constants.js';
import { postJson } from './api-client.js';
import { extractApiError } from './apiErrors.js';

function parseFilenameFromDisposition(header, fallback) {
  if (!header || typeof header !== 'string') {
    return fallback;
  }
  const utfMatch = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (utfMatch) {
    try {
      return decodeURIComponent(utfMatch[1].trim());
    } catch {
      return utfMatch[1].trim();
    }
  }
  const simpleMatch = header.match(/filename="([^"]+)"|filename=([^;]+)/i);
  if (simpleMatch) {
    return (simpleMatch[1] || simpleMatch[2] || fallback).trim();
  }
  return fallback;
}

/**
 * Pobiera plik CSV szablonu dla etapu i uruchamia zapis w przeglądarce.
 * @param {string | number} groupId
 * @param {string | number} stageId
 * @param {string} [stageName]
 */
export async function downloadStageTemplateCsv(groupId, stageId, stageName) {
  try {
    const base = getApiBaseUrl();
    const browserId = getOrCreateBrowserId();
    const response = await fetch(
      `${base}/groups/${encodeURIComponent(String(groupId))}/stages/${encodeURIComponent(String(stageId))}/template`,
      {
        method: 'GET',
        credentials: 'include',
        headers: {
          'X-Browser-ID': browserId,
        },
      },
    );

    if (!response.ok) {
      const text = await response.text();
      let data = text;
      try {
        data = JSON.parse(text);
      } catch {
        // leave as text
      }
      return { ok: false, error: extractApiError(data) || 'Nie udało się pobrać szablonu CSV.' };
    }

    const blob = await response.blob();
    const fallbackName = `szablon-${stageName || stageId}.csv`;
    const filename = parseFilenameFromDisposition(response.headers.get('Content-Disposition'), fallbackName);

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);

    return { ok: true, filename };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Nie udało się pobrać szablonu CSV.',
    };
  }
}

/**
 * Wysyła zawartość CSV do analizy różnic bez zapisywania zmian.
 * @param {string | number} groupId
 * @param {string | number} stageId
 * @param {string} csvContent
 */
export async function previewStageTemplateCsv(groupId, stageId, csvContent) {
  const result = await postJson(
    `/groups/${encodeURIComponent(String(groupId))}/stages/${encodeURIComponent(String(stageId))}/template/preview`,
    { csvContent },
  );
  if (!result.ok || !result.data || typeof result.data !== 'object') {
    return { ok: false, data: null, error: extractApiError(result.data) || 'Nie udało się przeanalizować pliku CSV.' };
  }
  return { ok: true, data: result.data };
}

/**
 * Zatwierdza import szablonu CSV (wyłącznie addytywnie — dodaje zaliczenia dla wartości „1”).
 * @param {string | number} groupId
 * @param {string | number} stageId
 * @param {string} csvContent
 * @param {boolean} createMissingActivities
 */
export async function applyStageTemplateCsv(groupId, stageId, csvContent, createMissingActivities) {
  const result = await postJson(
    `/groups/${encodeURIComponent(String(groupId))}/stages/${encodeURIComponent(String(stageId))}/template/apply`,
    { csvContent, createMissingActivities: Boolean(createMissingActivities) },
  );
  if (!result.ok || !result.data || typeof result.data !== 'object') {
    return { ok: false, data: null, error: extractApiError(result.data) || 'Nie udało się zastosować szablonu CSV.' };
  }
  return { ok: true, data: result.data };
}
