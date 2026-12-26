/**
 * @file driveUpload.api.test.js
 * @description Tests for entry image upload and storage usage requests and their typed errors.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DriveUploadError, findQuotaExceededError, getStorageUsage, uploadEntryImage } from './driveUpload.api.js';

const DRIVE_REF = '550e8400-e29b-41d4-a716-446655440000';
const QUOTA_BODY = {
  statusCode: 413,
  code: 'storage_quota_exceeded',
  quotaBytes: 104857600,
  usedBytes: 104000000,
  availableBytes: 857600,
  requestedBytes: 900000,
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('driveUpload.api', () => {
  let fetchMock;
  const file = new File(['png-bytes'], 'diagram.png', { type: 'image/png' });

  const uploadFailure = async () => {
    try {
      await uploadEntryImage(file);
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

  it('posts multipart with purpose "entry", the banner field and credentials', async () => {
    fetchMock.mockResolvedValue(jsonResponse({
      statusCode: 200, method: 'post', driveRef: ` ${DRIVE_REF} `, size: 420000, mimeType: 'image/webp', originalSize: 3100000, width: 1600, height: 900,
    }));

    const result = await uploadEntryImage(file);

    expect(result).toEqual({ driveRef: DRIVE_REF, size: 420000, originalSize: 3100000, width: 1600, height: 900 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url.endsWith('/drive')).toBe(true);
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('include');
    expect(init.headers).toHaveProperty('X-Browser-ID');
    expect(init.body.get('banner')).toBeInstanceOf(File);
    expect(JSON.parse(init.body.get('json'))).toEqual({
      drive: { method: 'post', driveRef: '', size: file.size, purpose: 'entry' },
    });
  });

  it('includes the public groupId when uploading from a group editor', async () => {
    fetchMock.mockResolvedValue(jsonResponse({
      statusCode: 200, method: 'post', driveRef: DRIVE_REF, size: 100, mimeType: 'image/webp', originalSize: 200, width: 10, height: 10,
    }));

    await uploadEntryImage(file, 100012);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body.get('json'))).toEqual({
      drive: { method: 'post', driveRef: '', size: file.size, purpose: 'entry', groupId: 100012 },
    });
  });

  it.each([
    ['413 with the quota body', jsonResponse(QUOTA_BODY, 413), 'storage_quota_exceeded'],
    ['415 unsupported type', jsonResponse({ statusCode: 415, code: 'unsupported_image_type' }, 415), 'unsupported_image_type'],
    ['422 too many pixels', jsonResponse({ statusCode: 422, code: 'image_dimensions_too_large' }, 422), 'image_dimensions_too_large'],
    ['422 too many frames', jsonResponse({ statusCode: 422, code: 'image_too_many_frames' }, 422), 'image_too_many_frames'],
    ['413 from multer / nginx without a body', new Response('<html>413</html>', { status: 413 }), 'too_large'],
    ['413 JSON without a known code', jsonResponse({ statusCode: 413, message: 'File too large' }, 413), 'too_large'],
    ['statusCode 403 inside HTTP 200', jsonResponse({ statusCode: 403 }), 'forbidden'],
    ['an unexpected 500', jsonResponse({ statusCode: 500 }, 500), 'unknown'],
    ['200 without a driveRef', jsonResponse({ statusCode: 200, driveRef: '' }), 'unknown'],
  ])('maps %s to a typed error', async (_label, response, code) => {
    fetchMock.mockResolvedValue(response);
    const error = await uploadFailure();
    expect(error).toBeInstanceOf(DriveUploadError);
    expect(error.code).toBe(code);
  });

  it('keeps the quota numbers in the error details', async () => {
    fetchMock.mockResolvedValue(jsonResponse(QUOTA_BODY, 413));
    const error = await uploadFailure();
    expect(error.details).toMatchObject({ quotaBytes: 104857600, usedBytes: 104000000 });
  });

  it('maps a rejected fetch to "network"', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    expect((await uploadFailure()).code).toBe('network');
  });

  it('reads the storage usage from /storage/usage', async () => {
    const usage = { quotaBytes: 100, usedBytes: 42, availableBytes: 58, usagePercent: 42, maxFileSizeBytes: 4194304, entryImageMaxDimension: 1600 };
    fetchMock.mockResolvedValue(jsonResponse(usage));

    await expect(getStorageUsage()).resolves.toEqual(usage);
    expect(fetchMock.mock.calls[0][0].endsWith('/storage/usage')).toBe(true);
  });

  it('reads group storage usage when groupId is provided', async () => {
    const usage = { quotaBytes: 52428800, usedBytes: 42, availableBytes: 52428758, usagePercent: 0, maxFileSizeBytes: 10485760, entryImageMaxFileBytes: 10485760, entryImageMaxDimension: 1600 };
    fetchMock.mockResolvedValue(jsonResponse(usage));

    await expect(getStorageUsage(100012)).resolves.toEqual(usage);
    expect(fetchMock.mock.calls[0][0]).toContain('/storage/usage?groupId=100012');
  });

  it('maps a 403 usage answer to "forbidden"', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ statusCode: 403 }, 403));
    await expect(getStorageUsage()).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('findQuotaExceededError only matches a 413 with the quota code', () => {
    expect(findQuotaExceededError(413, QUOTA_BODY)?.code).toBe('storage_quota_exceeded');
    expect(findQuotaExceededError(413, { code: 'other' })).toBeNull();
    expect(findQuotaExceededError(200, QUOTA_BODY)).toBeNull();
  });
});
