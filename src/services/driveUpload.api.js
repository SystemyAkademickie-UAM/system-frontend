/**
 * @file driveUpload.api.js
 * @description Entry image uploads to the organization storage (`POST /api/drive`, purpose `entry`)
 * and the storage usage read model (`GET /api/storage/usage`).
 */

import { getApiBaseUrl } from '../constants/api.constants.js';
import {
  DRIVE_UPLOAD_BACKEND_CODES,
  DRIVE_UPLOAD_ERROR_CODE,
  DRIVE_UPLOAD_FILE_FIELD,
  DRIVE_UPLOAD_JSON_FIELD,
  DRIVE_UPLOAD_PURPOSE_ENTRY,
  HTTP_STATUS_FORBIDDEN,
  HTTP_STATUS_PAYLOAD_TOO_LARGE,
  HTTP_STATUS_UNSUPPORTED_MEDIA_TYPE,
} from '../constants/driveUpload.constants.js';
import { getOrCreateBrowserId } from '../auth/browserIdStorage.js';
import { getJson } from './api-client.js';

/**
 * Typed failure of a drive request. `code` is one of `DRIVE_UPLOAD_ERROR_CODE`;
 * `details` carries the backend body (e.g. quota numbers) or the network cause.
 */
export class DriveUploadError extends Error {
  /**
   * @param {string} code
   * @param {Record<string, unknown>} [details]
   */
  constructor(code, details = {}) {
    super(code);
    this.name = 'DriveUploadError';
    this.code = code;
    this.details = details;
  }
}

function readJsonBody(text) {
  try {
    const parsed = JSON.parse(text);
    return parsed !== null && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function classifyHttpFailure(status, body) {
  if (DRIVE_UPLOAD_BACKEND_CODES.includes(body.code)) {
    return new DriveUploadError(body.code, body);
  }
  if (status === HTTP_STATUS_PAYLOAD_TOO_LARGE) {
    return new DriveUploadError(DRIVE_UPLOAD_ERROR_CODE.TOO_LARGE, body);
  }
  if (status === HTTP_STATUS_UNSUPPORTED_MEDIA_TYPE) {
    return new DriveUploadError(DRIVE_UPLOAD_ERROR_CODE.UNSUPPORTED_TYPE, body);
  }
  if (status === HTTP_STATUS_FORBIDDEN) {
    return new DriveUploadError(DRIVE_UPLOAD_ERROR_CODE.FORBIDDEN, body);
  }
  return new DriveUploadError(DRIVE_UPLOAD_ERROR_CODE.UNKNOWN, { ...body, status });
}

/**
 * Detects the 413 `storage_quota_exceeded` answer of `POST /api/drive` (used by banner uploads,
 * which keep their own request code and error messages for every other failure).
 * @param {number} status HTTP status of the response
 * @param {Record<string, unknown>} body parsed JSON body
 * @returns {DriveUploadError | null}
 */
export function findQuotaExceededError(status, body) {
  if (status !== HTTP_STATUS_PAYLOAD_TOO_LARGE || body?.code !== DRIVE_UPLOAD_ERROR_CODE.QUOTA_EXCEEDED) {
    return null;
  }
  return new DriveUploadError(DRIVE_UPLOAD_ERROR_CODE.QUOTA_EXCEEDED, body);
}

/**
 * Reads storage usage. Without `groupId` this is the organization quota.
 * With a public `groupId` it is the unified group quota (attachments + entry images).
 * @param {number | string} [groupId]
 * @returns {Promise<{ quotaBytes: number, usedBytes: number, availableBytes: number, usagePercent: number, maxFileSizeBytes: number, entryImageMaxFileBytes: number, entryImageMaxDimension: number }>}
 * @throws {DriveUploadError}
 */
export async function getStorageUsage(groupId) {
  const path = groupId === undefined || groupId === null || groupId === ''
    ? '/storage/usage'
    : `/storage/usage?groupId=${encodeURIComponent(String(groupId))}`;
  let result;
  try {
    result = await getJson(path);
  } catch (cause) {
    throw new DriveUploadError(DRIVE_UPLOAD_ERROR_CODE.NETWORK, { cause });
  }
  if (!result.ok) {
    throw classifyHttpFailure(result.status, typeof result.data === 'object' && result.data !== null ? result.data : {});
  }
  return result.data;
}

/**
 * Uploads an entry image. The server optimizes it (resized WebP without metadata) and
 * counts the stored size against the organization quota.
 * @param {File} file
 * @param {number | string} [groupId] public group id; when set, the image counts toward that group quota
 * @returns {Promise<{ driveRef: string, size: number, originalSize: number, width: number | null, height: number | null }>}
 * @throws {DriveUploadError}
 */
export async function uploadEntryImage(file, groupId) {
  const drive = { method: 'post', driveRef: '', size: file.size, purpose: DRIVE_UPLOAD_PURPOSE_ENTRY };
  if (groupId !== undefined && groupId !== null && groupId !== '') {
    drive.groupId = Number(groupId);
  }
  const formData = new FormData();
  formData.append(
    DRIVE_UPLOAD_JSON_FIELD,
    JSON.stringify({ drive }),
  );
  formData.append(DRIVE_UPLOAD_FILE_FIELD, file, file.name);

  let response;
  let text;
  try {
    response = await fetch(`${getApiBaseUrl()}/drive`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Browser-ID': getOrCreateBrowserId() },
      body: formData,
    });
    text = await response.text();
  } catch (cause) {
    throw new DriveUploadError(DRIVE_UPLOAD_ERROR_CODE.NETWORK, { cause });
  }

  const body = readJsonBody(text);
  if (!response.ok) {
    throw classifyHttpFailure(response.status, body);
  }
  if (body.statusCode === HTTP_STATUS_FORBIDDEN) {
    throw new DriveUploadError(DRIVE_UPLOAD_ERROR_CODE.FORBIDDEN, body);
  }
  if (typeof body.driveRef !== 'string' || body.driveRef.trim() === '') {
    throw new DriveUploadError(DRIVE_UPLOAD_ERROR_CODE.UNKNOWN, body);
  }

  return {
    driveRef: body.driveRef.trim(),
    size: body.size,
    originalSize: body.originalSize ?? file.size,
    width: body.width ?? null,
    height: body.height ?? null,
  };
}
