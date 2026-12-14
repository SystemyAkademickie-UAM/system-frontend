/**
 * @file imageUploadMessages.js
 * @description Bilingual messages for entry image upload failures and a resolver from a typed error code.
 */

import { DRIVE_UPLOAD_ERROR_CODE } from '../../../constants/driveUpload.constants.js';
import { formatMegabytesNumber, formatStorageSize } from '../../../utils/storage/formatStorageSize.js';

const QUOTAEXCEEDED__TEXTLABEL = {
  polish: 'Brak miejsca w przestrzeni dyskowej organizacji (zajęte {used} z {quota} MB). Poproś administratora o zwolnienie miejsca.',
  english: 'Your organization is out of disk space ({used} of {quota} MB used). Ask an administrator to free up space.',
};

const UNSUPPORTEDTYPE__TEXTLABEL = {
  polish: 'Ten typ pliku nie jest obsługiwany. Wybierz obraz PNG, JPEG, GIF lub WebP.',
  english: 'This file type is not supported. Choose a PNG, JPEG, GIF or WebP image.',
};

const DIMENSIONSTOOLARGE__TEXTLABEL = {
  polish: 'Obraz ma zbyt wiele pikseli. Zmniejsz jego wymiary i spróbuj ponownie.',
  english: 'The image has too many pixels. Reduce its dimensions and try again.',
};

const TOOMANYFRAMES__TEXTLABEL = {
  polish: 'Animacja ma zbyt wiele klatek. Skróć ją i spróbuj ponownie.',
  english: 'The animation has too many frames. Shorten it and try again.',
};

const TOOLARGE__TEXTLABEL = {
  polish: 'Plik jest za duży (limit: {limit}). Wybierz mniejszy obraz.',
  english: 'The file is too large (limit: {limit}). Choose a smaller image.',
};

const FORBIDDEN__TEXTLABEL = {
  polish: 'Obrazy do wpisów mogą przesyłać tylko osoby prowadzące.',
  english: 'Only lecturers can upload images for entries.',
};

const NETWORK__TEXTLABEL = {
  polish: 'Nie udało się przesłać pliku. Sprawdź połączenie z internetem i spróbuj ponownie.',
  english: 'The upload failed. Check your internet connection and try again.',
};

const UNKNOWN__TEXTLABEL = {
  polish: 'Nie udało się przesłać obrazu. Spróbuj ponownie.',
  english: 'Failed to upload the image. Please try again.',
};

const MESSAGE_BY_CODE = {
  [DRIVE_UPLOAD_ERROR_CODE.QUOTA_EXCEEDED]: QUOTAEXCEEDED__TEXTLABEL,
  [DRIVE_UPLOAD_ERROR_CODE.UNSUPPORTED_TYPE]: UNSUPPORTEDTYPE__TEXTLABEL,
  [DRIVE_UPLOAD_ERROR_CODE.DIMENSIONS_TOO_LARGE]: DIMENSIONSTOOLARGE__TEXTLABEL,
  [DRIVE_UPLOAD_ERROR_CODE.TOO_MANY_FRAMES]: TOOMANYFRAMES__TEXTLABEL,
  [DRIVE_UPLOAD_ERROR_CODE.TOO_LARGE]: TOOLARGE__TEXTLABEL,
  [DRIVE_UPLOAD_ERROR_CODE.FORBIDDEN]: FORBIDDEN__TEXTLABEL,
  [DRIVE_UPLOAD_ERROR_CODE.NETWORK]: NETWORK__TEXTLABEL,
};

/** Failures that are worth a "Try again" button (the same file may succeed). */
export const RETRYABLE_UPLOAD_ERROR_CODES = [DRIVE_UPLOAD_ERROR_CODE.NETWORK, DRIVE_UPLOAD_ERROR_CODE.UNKNOWN];

/**
 * @param {{ code: string, details?: { quotaBytes?: number, usedBytes?: number } }} error
 * @param {'polish' | 'english'} language
 * @param {{ maxFileSizeBytes: number }} context
 * @returns {string}
 */
export function resolveUploadErrorMessage(error, language, { maxFileSizeBytes }) {
  const template = (MESSAGE_BY_CODE[error.code] ?? UNKNOWN__TEXTLABEL)[language];
  return template
    .replace('{used}', formatMegabytesNumber(error.details?.usedBytes ?? 0, language))
    .replace('{quota}', formatMegabytesNumber(error.details?.quotaBytes ?? 0, language))
    .replace('{limit}', formatStorageSize(maxFileSizeBytes, language));
}
