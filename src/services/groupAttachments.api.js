/**
 * @file groupAttachments.api.js
 * @description Group Markdown attachment upload/list/delete and admin per-group storage helpers.
 */

import { getApiBaseUrl } from '../constants/api.constants.js';
import {
  GROUP_ATTACHMENT_API_PATH,
  GROUP_ATTACHMENT_MARKDOWN_PATH_PREFIX,
  GROUP_ATTACHMENT_BACKEND_CODES,
  GROUP_ATTACHMENT_ERROR_CODE,
  GROUP_ATTACHMENT_PATH_PATTERN,
  GROUP_ATTACHMENT_UPLOAD_FIELD,
  HTTP_STATUS_FORBIDDEN,
  HTTP_STATUS_NOT_FOUND,
  HTTP_STATUS_PAYLOAD_TOO_LARGE,
} from '../constants/groupAttachment.constants.js';
import { getOrCreateBrowserId } from '../auth/browserIdStorage.js';

const GROUP_ID_QUERY = 'groupId';

/**
 * Typed failure of a group attachment request. `code` is one of `GROUP_ATTACHMENT_ERROR_CODE`;
 * `details` carries the backend body (quota numbers) or the network cause.
 */
export class GroupAttachmentError extends Error {
  /**
   * @param {string} code
   * @param {Record<string, unknown>} [details]
   */
  constructor(code, details = {}) {
    super(code);
    this.name = 'GroupAttachmentError';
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
  if (GROUP_ATTACHMENT_BACKEND_CODES.includes(body.code)) {
    return new GroupAttachmentError(body.code, body);
  }
  if (status === HTTP_STATUS_PAYLOAD_TOO_LARGE) {
    return new GroupAttachmentError(GROUP_ATTACHMENT_ERROR_CODE.FILE_TOO_LARGE, body);
  }
  if (status === HTTP_STATUS_FORBIDDEN) {
    return new GroupAttachmentError(GROUP_ATTACHMENT_ERROR_CODE.FORBIDDEN, body);
  }
  if (status === HTTP_STATUS_NOT_FOUND) {
    return new GroupAttachmentError(GROUP_ATTACHMENT_ERROR_CODE.NOT_FOUND, body);
  }
  return new GroupAttachmentError(GROUP_ATTACHMENT_ERROR_CODE.UNKNOWN, { ...body, status });
}

function requestHeaders() {
  return { 'X-Browser-ID': getOrCreateBrowserId() };
}

async function requestJson(path, init = {}) {
  let response;
  let text;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      credentials: 'include',
      ...init,
      headers: { ...requestHeaders(), ...(init.headers ?? {}) },
    });
    text = await response.text();
  } catch (cause) {
    throw new GroupAttachmentError(GROUP_ATTACHMENT_ERROR_CODE.NETWORK, { cause });
  }

  const body = readJsonBody(text);
  if (!response.ok) {
    throw classifyHttpFailure(response.status, body);
  }
  return body;
}

/**
 * @param {unknown} url
 * @returns {boolean}
 */
export function isGroupAttachmentPath(url) {
  return typeof url === 'string' && GROUP_ATTACHMENT_PATH_PATTERN.test(url.trim());
}

/**
 * Resolves `/attachments/:id` to `${getApiBaseUrl()}/attachments/:id`.
 * @param {unknown} path
 * @returns {string | null}
 */
export function buildGroupAttachmentUrl(path) {
  if (!isGroupAttachmentPath(path)) {
    return null;
  }
  return getGroupAttachmentDownloadUrl(
    String(path).trim().slice(GROUP_ATTACHMENT_MARKDOWN_PATH_PREFIX.length),
  );
}

/**
 * @param {string} attachmentId
 * @returns {string}
 */
export function getGroupAttachmentDownloadUrl(attachmentId) {
  const base = getApiBaseUrl();
  const apiPath = `${GROUP_ATTACHMENT_API_PATH}/${attachmentId}`;
  if (!base) {
    return apiPath;
  }
  return `${base}${apiPath}`;
}

/**
 * @param {number | string} groupId
 * @returns {Promise<{ items: object[], usedBytes: number, quotaBytes: number, fileCount: number, maxFileBytes: number }>}
 */
export async function listGroupAttachments(groupId) {
  return requestJson(`${GROUP_ATTACHMENT_API_PATH}?${GROUP_ID_QUERY}=${encodeURIComponent(groupId)}`, { method: 'GET' });
}

/**
 * @param {number | string} groupId
 * @param {File} file
 * @returns {Promise<object>}
 */
export async function uploadGroupAttachment(groupId, file) {
  const formData = new FormData();
  formData.append(GROUP_ATTACHMENT_UPLOAD_FIELD, file, file.name);
  formData.append(GROUP_ID_QUERY, String(groupId));
  return requestJson(GROUP_ATTACHMENT_API_PATH, {
    method: 'POST',
    body: formData,
  });
}

/**
 * @param {string} attachmentId
 * @returns {Promise<{ releasedBytes: number, usedBytes: number }>}
 */
export async function deleteGroupAttachment(attachmentId) {
  return requestJson(`${GROUP_ATTACHMENT_API_PATH}/${attachmentId}`, { method: 'DELETE' });
}

/**
 * @param {number} organizationId
 */
export async function listAdminOrganizationGroupStorage(organizationId) {
  return requestJson(`/admin/organizations/${organizationId}/groups/storage`, { method: 'GET' });
}

/**
 * @param {number} organizationId
 * @param {number} groupId
 */
export async function getAdminGroupStorageDetail(organizationId, groupId) {
  return requestJson(`/admin/organizations/${organizationId}/groups/${groupId}/storage`, { method: 'GET' });
}

/**
 * @param {number} organizationId
 * @param {number} groupId
 * @param {string} attachmentId
 */
export async function deleteAdminGroupAttachment(organizationId, groupId, attachmentId) {
  return requestJson(
    `/admin/organizations/${organizationId}/groups/${groupId}/storage/files/${attachmentId}`,
    { method: 'DELETE' },
  );
}

/**
 * @param {number} organizationId
 * @param {number} groupId
 */
export async function cleanAdminGroupStorage(organizationId, groupId) {
  return requestJson(`/admin/organizations/${organizationId}/groups/${groupId}/storage`, { method: 'DELETE' });
}
