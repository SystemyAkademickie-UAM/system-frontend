/**
 * @file markdownImage.js
 * @description Pure helpers that validate and resolve image sources found in post markdown.
 * Only `https:` URLs and `drive:<uuid-v4>` references are accepted; everything else is rejected.
 */

// === IMPORTY I STAŁE MODUŁU ===
import { buildDriveBannerUrl } from '../../../constants/drive.constants.js';
import { buildGroupAttachmentUrl, isGroupAttachmentPath } from '../../../services/groupAttachments.api.js';

/** Minimum height (px) reserved for a loading or unavailable image, so the layout does not jump. */
export const IMAGE_PLACEHOLDER_MIN_HEIGHT_PX = 96;

/** Maximum rendered image height (px). */
export const IMAGE_MAX_HEIGHT_PX = 480;

/** Scheme prefix of a reference to a file in the maq drive storage. */
export const DRIVE_IMAGE_PREFIX = 'drive:';

const EXTERNAL_IMAGE_PREFIX = /^https:\/\//i;
const UNSAFE_URL_CHARACTERS = /[\s\u0000-\u001f\u007f]/;
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// === GŁÓWNA LOGIKA NARZĘDZIOWA I EKSPORTY ===
/**
 * Any https host is allowed (no allow-list yet); credentials in the URL are rejected.
 *
 * @param {unknown} url
 * @returns {boolean}
 */
export function isAllowedExternalImageUrl(url) {
  if (typeof url !== 'string') {
    return false;
  }
  if (!EXTERNAL_IMAGE_PREFIX.test(url) || UNSAFE_URL_CHARACTERS.test(url)) {
    return false;
  }

  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:'
      && parsed.hostname.length > 0
      && parsed.username === ''
      && parsed.password === '';
  } catch {
    return false;
  }
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
export function isDriveUuid(value) {
  return typeof value === 'string' && UUID_V4_PATTERN.test(value);
}

/**
 * Resolves a markdown image source to a loadable URL.
 *
 * @param {unknown} src
 * @returns {{ kind: 'external' | 'drive' | 'attachment', url: string } | null} `null` when the source is not allowed.
 */
export function resolveImageSrc(src) {
  if (typeof src !== 'string') {
    return null;
  }

  if (isGroupAttachmentPath(src)) {
    const url = buildGroupAttachmentUrl(src);
    return url ? { kind: 'attachment', url } : null;
  }

  if (src.startsWith(DRIVE_IMAGE_PREFIX)) {
    const uuid = src.slice(DRIVE_IMAGE_PREFIX.length);
    if (!isDriveUuid(uuid)) {
      return null;
    }
    const url = buildDriveBannerUrl(uuid);
    return url ? { kind: 'drive', url } : null;
  }

  return isAllowedExternalImageUrl(src) ? { kind: 'external', url: src } : null;
}
