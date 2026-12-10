/**
 * @file templateJsonFile.js
 * @description Narzędzia do parsowania, walidacji i pobierania plików JSON galerii szablonów.
 */

export const GROUP_TEMPLATE_JSON_FORMAT = 'maq-group-templates';
export const GROUP_TEMPLATE_JSON_FORMAT_VERSION = 1;
export const MAX_TEMPLATE_JSON_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_TEMPLATE_IMPORT_COUNT = 100;

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Parsuje i wstępnie waliduje zawartość pliku JSON szablonów (zarówno eksport galerii, jak i pojedynczy szablon).
 *
 * @param {string} rawText
 * @returns {{ ok: true, payload: { format: string, formatVersion: number, templates: object[] } } | { ok: false, errorCode: string, detail?: string }}
 */
export function parseTemplateImportJson(rawText) {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    return { ok: false, errorCode: 'empty' };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (error) {
    return {
      ok: false,
      errorCode: 'invalidJson',
      detail: error instanceof Error ? error.message : String(error),
    };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, errorCode: 'invalidStructure' };
  }

  let rawTemplates;
  let format = GROUP_TEMPLATE_JSON_FORMAT;
  let formatVersion = GROUP_TEMPLATE_JSON_FORMAT_VERSION;

  if (Array.isArray(parsed.templates)) {
    if (parsed.format !== undefined && parsed.format !== GROUP_TEMPLATE_JSON_FORMAT) {
      return { ok: false, errorCode: 'unsupportedFormat', detail: String(parsed.format) };
    }
    if (
      parsed.formatVersion !== undefined &&
      Number(parsed.formatVersion) !== GROUP_TEMPLATE_JSON_FORMAT_VERSION
    ) {
      return {
        ok: false,
        errorCode: 'unsupportedVersion',
        detail: String(parsed.formatVersion),
      };
    }
    format = parsed.format ?? GROUP_TEMPLATE_JSON_FORMAT;
    formatVersion =
      parsed.formatVersion !== undefined
        ? Number(parsed.formatVersion)
        : GROUP_TEMPLATE_JSON_FORMAT_VERSION;
    rawTemplates = parsed.templates;
  } else if (typeof parsed.name === 'string' && isPlainObject(parsed.data)) {
    rawTemplates = [parsed];
  } else {
    return { ok: false, errorCode: 'invalidStructure' };
  }

  if (rawTemplates.length === 0) {
    return { ok: false, errorCode: 'noTemplates' };
  }
  if (rawTemplates.length > MAX_TEMPLATE_IMPORT_COUNT) {
    return {
      ok: false,
      errorCode: 'tooManyTemplates',
      detail: String(rawTemplates.length),
    };
  }

  const normalizedTemplates = [];
  for (let i = 0; i < rawTemplates.length; i += 1) {
    const entry = rawTemplates[i];
    if (!isPlainObject(entry)) {
      return { ok: false, errorCode: 'invalidEntry', detail: String(i + 1) };
    }
    const name = typeof entry.name === 'string' ? entry.name.trim() : '';
    if (!name) {
      return { ok: false, errorCode: 'missingName', detail: String(i + 1) };
    }
    if (!isPlainObject(entry.data) || !isPlainObject(entry.data.group)) {
      return { ok: false, errorCode: 'missingGroupData', detail: name };
    }
    if (
      typeof entry.data.group.name !== 'string' ||
      entry.data.group.name.trim().length === 0
    ) {
      return { ok: false, errorCode: 'missingGroupName', detail: name };
    }

    normalizedTemplates.push({
      name,
      description: entry.description != null ? String(entry.description) : null,
      isPublic: Boolean(entry.isPublic),
      data: entry.data,
    });
  }

  return {
    ok: true,
    payload: {
      format,
      formatVersion,
      templates: normalizedTemplates,
    },
  };
}

function toSafeSlug(text) {
  const ascii = String(text ?? '')
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii.slice(0, 40) || 'szablon';
}

/**
 * Tworzy bezpieczną nazwę pliku JSON dla eksportu galerii lub pojedynczego szablonu.
 *
 * @param {{ scope?: 'public' | 'my', favoritesOnly?: boolean, singleTemplateName?: string }} [options]
 * @returns {string}
 */
export function buildTemplateExportFilename({
  scope = 'public',
  favoritesOnly = false,
  singleTemplateName = '',
} = {}) {
  const datePart = new Date().toISOString().slice(0, 10);
  if (singleTemplateName.trim()) {
    return `maq-template-${toSafeSlug(singleTemplateName)}-${datePart}.json`;
  }
  if (scope === 'my') {
    return `maq-templates-my-${datePart}.json`;
  }
  if (favoritesOnly) {
    return `maq-templates-favorites-${datePart}.json`;
  }
  return `maq-templates-gallery-${datePart}.json`;
}

/**
 * Uruchamia pobranie pliku JSON w przeglądarce.
 *
 * @param {object} payload
 * @param {string} filename
 */
export function triggerJsonFileDownload(payload, filename) {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
