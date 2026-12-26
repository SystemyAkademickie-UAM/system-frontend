/**
 * @file groupAttachment.constants.js
 * @description Limits, allow-list and error codes for group Markdown file attachments.
 */

import { BYTES_PER_MEGABYTE } from './driveUpload.constants.js';

export const GROUP_ATTACHMENT_ALLOWED_EXTENSIONS = [
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'pdf',
  'txt',
  'csv',
  'md',
  'zip',
  'docx',
  'xlsx',
  'pptx',
  'odt',
  'ods',
  'odp',
];

export const GROUP_ATTACHMENT_ACCEPT_ATTRIBUTE = GROUP_ATTACHMENT_ALLOWED_EXTENSIONS
  .map((extension) => `.${extension}`)
  .join(',');

const FALLBACK_MAX_FILE_MEBIBYTES = 10;
const FALLBACK_GROUP_QUOTA_MEBIBYTES = 50;

/** Used only when the list call has not returned `maxFileBytes` yet. */
export const GROUP_ATTACHMENT_FALLBACK_MAX_FILE_BYTES = FALLBACK_MAX_FILE_MEBIBYTES * BYTES_PER_MEGABYTE;

/** Used only when the list call has not returned `quotaBytes` yet. */
export const GROUP_ATTACHMENT_FALLBACK_GROUP_QUOTA_BYTES = FALLBACK_GROUP_QUOTA_MEBIBYTES * BYTES_PER_MEGABYTE;

export const GROUP_ATTACHMENT_MARKDOWN_PATH_PREFIX = '/attachments/';

export const GROUP_ATTACHMENT_PATH_PATTERN =
  /^\/attachments\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

export const GROUP_ATTACHMENT_API_PATH = '/attachments';

export const GROUP_ATTACHMENT_UPLOAD_FIELD = 'file';

export const HTTP_STATUS_BAD_REQUEST = 400;
export const HTTP_STATUS_FORBIDDEN = 403;
export const HTTP_STATUS_NOT_FOUND = 404;
export const HTTP_STATUS_PAYLOAD_TOO_LARGE = 413;

export const GROUP_ATTACHMENT_USAGE_WARNING_PERCENT = 75;
export const GROUP_ATTACHMENT_USAGE_CRITICAL_PERCENT = 90;
export const GROUP_ATTACHMENT_BAR_MIN_PERCENT = 2;

/** Typed error codes thrown by `groupAttachments.api.js` and returned by the backend in `code`. */
export const GROUP_ATTACHMENT_ERROR_CODE = Object.freeze({
  UNSUPPORTED_TYPE: 'unsupported_file_type',
  FILE_TOO_LARGE: 'file_too_large',
  GROUP_QUOTA_EXCEEDED: 'group_storage_quota_exceeded',
  ORG_QUOTA_EXCEEDED: 'storage_quota_exceeded',
  FORBIDDEN: 'forbidden',
  NOT_FOUND: 'not_found',
  NETWORK: 'network',
  UNKNOWN: 'unknown',
});

export const GROUP_ATTACHMENT_BACKEND_CODES = Object.freeze([
  GROUP_ATTACHMENT_ERROR_CODE.UNSUPPORTED_TYPE,
  GROUP_ATTACHMENT_ERROR_CODE.FILE_TOO_LARGE,
  GROUP_ATTACHMENT_ERROR_CODE.GROUP_QUOTA_EXCEEDED,
  GROUP_ATTACHMENT_ERROR_CODE.ORG_QUOTA_EXCEEDED,
]);
