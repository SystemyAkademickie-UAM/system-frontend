/**
 * @file groupAttachments.api.test.js
 * @description Tests for group attachment upload/list/delete, admin storage helpers and URL validation.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GroupAttachmentError,
  buildGroupAttachmentUrl,
  cleanAdminGroupStorage,
  deleteAdminGroupAttachment,
  deleteGroupAttachment,
  getAdminGroupStorageDetail,
  getGroupAttachmentDownloadUrl,
  isGroupAttachmentPath,
  listAdminOrganizationGroupStorage,
  listGroupAttachments,
  uploadGroupAttachment,
} from './groupAttachments.api.js';

const GROUP_ID = 12;
const ATTACHMENT_ID = '3f2b8c1e-9d4a-4e6b-8a1f-0c5d7e9b2a41';
const ATTACHMENT_PATH = `/attachments/${ATTACHMENT_ID}`;
const ORGANIZATION_ID = 1;

const ATTACHMENT_DTO = {
  id: ATTACHMENT_ID,
  groupId: GROUP_ID,
  originalFilename: 'notes.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 1200,
  createdAt: '2026-12-01T10:00:00.000Z',
  uploaderUserId: 7,
  url: ATTACHMENT_PATH,
  markdown: `[notes.pdf](${ATTACHMENT_PATH})`,
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('groupAttachments.api', () => {
  let fetchMock;
  const file = new File(['pdf-bytes'], 'notes.pdf', { type: 'application/pdf' });

  const uploadFailure = async () => {
    try {
      await uploadGroupAttachment(GROUP_ID, file);
    } catch (error) {
      return error;
    }
    throw new Error('Expected the upload to fail');
  };

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('accepts only strict group attachment paths', () => {
    expect(isGroupAttachmentPath(ATTACHMENT_PATH)).toBe(true);
    expect(isGroupAttachmentPath('/attachments/not-a-uuid')).toBe(false);
    expect(isGroupAttachmentPath('/relative.png')).toBe(false);
    expect(isGroupAttachmentPath('/api/groups/12/attachments/' + ATTACHMENT_ID)).toBe(false);
    expect(isGroupAttachmentPath('https://evil.test' + ATTACHMENT_PATH)).toBe(false);
  });

  it('resolves a valid attachment path through the API base URL', () => {
    const resolved = buildGroupAttachmentUrl(ATTACHMENT_PATH);
    expect(resolved.endsWith(`/attachments/${ATTACHMENT_ID}`)).toBe(true);
    expect(getGroupAttachmentDownloadUrl(ATTACHMENT_ID).endsWith(`/attachments/${ATTACHMENT_ID}`)).toBe(true);
    expect(buildGroupAttachmentUrl('/relative.png')).toBeNull();
  });

  it('posts multipart with the file field, credentials and browser id', async () => {
    fetchMock.mockResolvedValue(jsonResponse(ATTACHMENT_DTO, 201));

    await expect(uploadGroupAttachment(GROUP_ID, file)).resolves.toEqual(ATTACHMENT_DTO);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url.endsWith('/attachments')).toBe(true);
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('include');
    expect(init.headers).toHaveProperty('X-Browser-ID');
    expect(init.body.get('file')).toBeInstanceOf(File);
    expect(init.body.get('groupId')).toBe(String(GROUP_ID));
  });

  it.each([
    ['400 unsupported type', jsonResponse({ statusCode: 400, code: 'unsupported_file_type' }, 400), 'unsupported_file_type'],
    ['403 forbidden', jsonResponse({ statusCode: 403 }, 403), 'forbidden'],
    ['413 file too large', jsonResponse({ statusCode: 413, code: 'file_too_large' }, 413), 'file_too_large'],
    ['413 group quota', jsonResponse({
      statusCode: 413,
      code: 'group_storage_quota_exceeded',
      quotaBytes: 52428800,
      usedBytes: 52000000,
      availableBytes: 428800,
      requestedBytes: 900000,
    }, 413), 'group_storage_quota_exceeded'],
    ['413 organization quota', jsonResponse({
      statusCode: 413,
      code: 'storage_quota_exceeded',
      quotaBytes: 104857600,
      usedBytes: 104000000,
    }, 413), 'storage_quota_exceeded'],
    ['an unexpected 500', jsonResponse({ statusCode: 500 }, 500), 'unknown'],
  ])('maps %s to a typed error', async (_label, response, code) => {
    fetchMock.mockResolvedValue(response);
    const error = await uploadFailure();
    expect(error).toBeInstanceOf(GroupAttachmentError);
    expect(error.code).toBe(code);
  });

  it('keeps quota numbers in the error details', async () => {
    fetchMock.mockResolvedValue(jsonResponse({
      statusCode: 413,
      code: 'group_storage_quota_exceeded',
      quotaBytes: 52428800,
      usedBytes: 52000000,
    }, 413));
    const error = await uploadFailure();
    expect(error.details).toMatchObject({ quotaBytes: 52428800, usedBytes: 52000000 });
  });

  it('maps a rejected fetch to "network"', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    expect((await uploadFailure()).code).toBe('network');
  });

  it('lists group attachments', async () => {
    const payload = {
      items: [ATTACHMENT_DTO],
      usedBytes: 1200,
      quotaBytes: 52428800,
      fileCount: 1,
      maxFileBytes: 10485760,
    };
    fetchMock.mockResolvedValue(jsonResponse(payload));
    await expect(listGroupAttachments(GROUP_ID)).resolves.toEqual(payload);
    expect(fetchMock.mock.calls[0][0].endsWith(`/attachments?groupId=${GROUP_ID}`)).toBe(true);
    expect(fetchMock.mock.calls[0][1].credentials).toBe('include');
    expect(fetchMock.mock.calls[0][1].headers).toHaveProperty('X-Browser-ID');
  });

  it('deletes a group attachment', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ releasedBytes: 1200, usedBytes: 0 }));
    await expect(deleteGroupAttachment(ATTACHMENT_ID)).resolves.toEqual({
      releasedBytes: 1200,
      usedBytes: 0,
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url.endsWith(`/attachments/${ATTACHMENT_ID}`)).toBe(true);
    expect(init.method).toBe('DELETE');
  });

  it('loads admin organization group storage, detail, delete and clean', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ organization: { quotaBytes: 1, usedBytes: 0 }, groups: [] }))
      .mockResolvedValueOnce(jsonResponse({ groupId: GROUP_ID, files: [] }))
      .mockResolvedValueOnce(jsonResponse({ releasedBytes: 10, usedBytes: 0 }))
      .mockResolvedValueOnce(jsonResponse({ deletedCount: 2, releasedBytes: 20 }));

    await listAdminOrganizationGroupStorage(ORGANIZATION_ID);
    await getAdminGroupStorageDetail(ORGANIZATION_ID, GROUP_ID);
    await deleteAdminGroupAttachment(ORGANIZATION_ID, GROUP_ID, ATTACHMENT_ID);
    await cleanAdminGroupStorage(ORGANIZATION_ID, GROUP_ID);

    expect(fetchMock.mock.calls[0][0].endsWith(`/admin/organizations/${ORGANIZATION_ID}/groups/storage`)).toBe(true);
    expect(fetchMock.mock.calls[1][0].endsWith(`/admin/organizations/${ORGANIZATION_ID}/groups/${GROUP_ID}/storage`)).toBe(true);
    expect(fetchMock.mock.calls[2][0].endsWith(`/admin/organizations/${ORGANIZATION_ID}/groups/${GROUP_ID}/storage/files/${ATTACHMENT_ID}`)).toBe(true);
    expect(fetchMock.mock.calls[2][1].method).toBe('DELETE');
    expect(fetchMock.mock.calls[3][0].endsWith(`/admin/organizations/${ORGANIZATION_ID}/groups/${GROUP_ID}/storage`)).toBe(true);
    expect(fetchMock.mock.calls[3][1].method).toBe('DELETE');
  });
});
