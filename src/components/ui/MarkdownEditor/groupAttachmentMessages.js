/**
 * @file groupAttachmentMessages.js
 * @description Bilingual messages for group attachment upload failures.
 */

import { GROUP_ATTACHMENT_ERROR_CODE } from '../../../constants/groupAttachment.constants.js';
import { formatMegabytesNumber, formatStorageSize } from '../../../utils/storage/formatStorageSize.js';

const FILETOOLARGE__TEXTLABEL = {
  polish: 'Plik jest za duży (limit: {limit}). Wybierz mniejszy plik.',
  english: 'The file is too large (limit: {limit}). Choose a smaller file.',
};

const GROUPQUOTA__TEXTLABEL = {
  polish: 'Brak miejsca w załącznikach grupy (zajęte {used} z {quota}). Usuń zbędne pliki albo poproś administratora.',
  english: 'This group is out of attachment space ({used} of {quota} used). Delete unused files or ask an administrator.',
};

const ORGQUOTA__TEXTLABEL = {
  polish: 'Brak miejsca w przestrzeni dyskowej organizacji (zajęte {used} z {quota} MB). Poproś administratora o zwolnienie miejsca.',
  english: 'Your organization is out of disk space ({used} of {quota} MB used). Ask an administrator to free up space.',
};

const UNSUPPORTEDTYPE__TEXTLABEL = {
  polish: 'Ten typ pliku nie jest obsługiwany. Dozwolone: PNG, JPG, JPEG, GIF, WebP, PDF, TXT, CSV, MD, ZIP, DOCX, XLSX, PPTX, ODT, ODS, ODP. Pliki SVG, HTML i programy wykonywalne są blokowane.',
  english: 'This file type is not supported. Allowed: PNG, JPG, JPEG, GIF, WebP, PDF, TXT, CSV, MD, ZIP, DOCX, XLSX, PPTX, ODT, ODS, ODP. SVG, HTML and executable files are blocked.',
};

const FORBIDDEN__TEXTLABEL = {
  polish: 'Nie masz uprawnień do zarządzania plikami tej grupy.',
  english: 'You do not have permission to manage files in this group.',
};

const NOTFOUND__TEXTLABEL = {
  polish: 'Nie znaleziono pliku lub grupy.',
  english: 'The file or group was not found.',
};

const NETWORK__TEXTLABEL = {
  polish: 'Nie udało się przesłać pliku. Sprawdź połączenie z internetem i spróbuj ponownie.',
  english: 'The upload failed. Check your internet connection and try again.',
};

const UNKNOWN__TEXTLABEL = {
  polish: 'Nie udało się wykonać operacji na pliku. Spróbuj ponownie.',
  english: 'The file operation failed. Please try again.',
};

const MESSAGE_BY_CODE = {
  [GROUP_ATTACHMENT_ERROR_CODE.FILE_TOO_LARGE]: FILETOOLARGE__TEXTLABEL,
  [GROUP_ATTACHMENT_ERROR_CODE.GROUP_QUOTA_EXCEEDED]: GROUPQUOTA__TEXTLABEL,
  [GROUP_ATTACHMENT_ERROR_CODE.ORG_QUOTA_EXCEEDED]: ORGQUOTA__TEXTLABEL,
  [GROUP_ATTACHMENT_ERROR_CODE.UNSUPPORTED_TYPE]: UNSUPPORTEDTYPE__TEXTLABEL,
  [GROUP_ATTACHMENT_ERROR_CODE.FORBIDDEN]: FORBIDDEN__TEXTLABEL,
  [GROUP_ATTACHMENT_ERROR_CODE.NOT_FOUND]: NOTFOUND__TEXTLABEL,
  [GROUP_ATTACHMENT_ERROR_CODE.NETWORK]: NETWORK__TEXTLABEL,
};

/** Failures that are worth a "Try again" button (the same file may succeed). */
export const RETRYABLE_ATTACHMENT_ERROR_CODES = [
  GROUP_ATTACHMENT_ERROR_CODE.NETWORK,
  GROUP_ATTACHMENT_ERROR_CODE.UNKNOWN,
];

/**
 * @param {{ code: string, details?: { quotaBytes?: number, usedBytes?: number } }} error
 * @param {'polish' | 'english'} language
 * @param {{ maxFileBytes: number, quotaBytes?: number }} context
 * @returns {string}
 */
export function resolveAttachmentErrorMessage(error, language, { maxFileBytes, quotaBytes }) {
  const template = (MESSAGE_BY_CODE[error.code] ?? UNKNOWN__TEXTLABEL)[language];
  const usedBytes = error.details?.usedBytes ?? 0;
  const resolvedQuota = error.details?.quotaBytes ?? quotaBytes ?? 0;
  return template
    .replace('{used}', error.code === GROUP_ATTACHMENT_ERROR_CODE.ORG_QUOTA_EXCEEDED
      ? formatMegabytesNumber(usedBytes, language)
      : formatStorageSize(usedBytes, language))
    .replace('{quota}', error.code === GROUP_ATTACHMENT_ERROR_CODE.ORG_QUOTA_EXCEEDED
      ? formatMegabytesNumber(resolvedQuota, language)
      : formatStorageSize(resolvedQuota, language))
    .replace('{limit}', formatStorageSize(maxFileBytes, language));
}
