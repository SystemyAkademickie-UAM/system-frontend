/**
 * @file driveUpload.constants.js
 * @description Constants for uploading images to the organization file storage ("drive").
 */

export const BYTES_PER_KILOBYTE = 1024;
export const BYTES_PER_MEGABYTE = BYTES_PER_KILOBYTE * BYTES_PER_KILOBYTE;
export const PERCENT_FULL = 100;

/** Usage bar turns into a warning from this percentage of the quota. */
export const STORAGE_USAGE_WARNING_PERCENT = 90;

/** Entry uploads are blocked on the client only when nothing at all is available. */
export const STORAGE_NO_SPACE_AVAILABLE_BYTES = 0;

const ENTRY_IMAGE_FALLBACK_MAX_FILE_MEBIBYTES = 10;

/** Mirrors the backend default `GROUP_ATTACHMENT_MAX_FILE_BYTES`; used only when the usage call failed. */
export const ENTRY_IMAGE_FALLBACK_MAX_FILE_BYTES = ENTRY_IMAGE_FALLBACK_MAX_FILE_MEBIBYTES * BYTES_PER_MEGABYTE;

/** Entry images are accepted as PNG, JPEG, GIF and WebP only (no SVG). */
export const ENTRY_IMAGE_ACCEPTED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
export const ENTRY_IMAGE_ACCEPT_ATTRIBUTE = ENTRY_IMAGE_ACCEPTED_MIME_TYPES.join(',');

export const DRIVE_UPLOAD_PURPOSE_ENTRY = 'entry';
export const DRIVE_UPLOAD_FILE_FIELD = 'banner';
export const DRIVE_UPLOAD_JSON_FIELD = 'json';

export const HTTP_STATUS_FORBIDDEN = 403;
export const HTTP_STATUS_PAYLOAD_TOO_LARGE = 413;
export const HTTP_STATUS_UNSUPPORTED_MEDIA_TYPE = 415;

/** Typed error codes thrown by `driveUpload.api.js` and returned by the backend in `code`. */
export const DRIVE_UPLOAD_ERROR_CODE = Object.freeze({
  QUOTA_EXCEEDED: 'storage_quota_exceeded',
  GROUP_QUOTA_EXCEEDED: 'group_storage_quota_exceeded',
  UNSUPPORTED_TYPE: 'unsupported_image_type',
  DIMENSIONS_TOO_LARGE: 'image_dimensions_too_large',
  TOO_MANY_FRAMES: 'image_too_many_frames',
  TOO_LARGE: 'too_large',
  FORBIDDEN: 'forbidden',
  NETWORK: 'network',
  UNKNOWN: 'unknown',
});

/** Backend `code` values that map one-to-one onto a typed upload error. */
export const DRIVE_UPLOAD_BACKEND_CODES = [
  DRIVE_UPLOAD_ERROR_CODE.QUOTA_EXCEEDED,
  DRIVE_UPLOAD_ERROR_CODE.GROUP_QUOTA_EXCEEDED,
  DRIVE_UPLOAD_ERROR_CODE.UNSUPPORTED_TYPE,
  DRIVE_UPLOAD_ERROR_CODE.DIMENSIONS_TOO_LARGE,
  DRIVE_UPLOAD_ERROR_CODE.TOO_MANY_FRAMES,
];

/** Admin deletion: backend `code` of the 409 response when a file is still a group banner. */
export const FILE_IN_USE_CODE = 'file_in_use';
