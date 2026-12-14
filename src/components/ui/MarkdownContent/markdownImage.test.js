/**
 * @file markdownImage.test.js
 * @description Unit tests for the strict markdown image source helpers.
 */

import { describe, expect, it } from 'vitest';
import { isAllowedExternalImageUrl, isDriveUuid, resolveImageSrc } from './markdownImage.js';

const VALID_UUID = '3f2b8c1e-9d4a-4e6b-8a1f-0c5d7e9b2a41';

describe('isAllowedExternalImageUrl', () => {
  it('accepts any https host', () => {
    expect(isAllowedExternalImageUrl('https://app.example.test/a.png')).toBe(true);
    expect(isAllowedExternalImageUrl('https://cdn.other.test:8443/x?y=1#z')).toBe(true);
  });

  it.each([
    'http://app.example.test/a.png',
    '//app.example.test/a.png',
    '/a.png',
    'a.png',
    'data:image/png;base64,AAAA',
    'blob:https://app.example.test/1',
    'javascript:alert(1)',
    'https://user:pass@app.example.test/a.png',
    'https://',
    'https://app.example.test/a b.png',
    '',
    null,
    undefined,
    42,
  ])('rejects %s', (value) => {
    expect(isAllowedExternalImageUrl(value)).toBe(false);
  });
});

describe('resolveImageSrc', () => {
  it('resolves external https urls', () => {
    expect(resolveImageSrc('https://app.example.test/a.png')).toEqual({
      kind: 'external',
      url: 'https://app.example.test/a.png',
    });
  });

  it('resolves drive references to the API drive url', () => {
    const resolved = resolveImageSrc(`drive:${VALID_UUID}`);
    expect(resolved.kind).toBe('drive');
    expect(resolved.url.endsWith(`/drive/${VALID_UUID}`)).toBe(true);
  });

  it.each(['drive:', 'drive:abc', `drive:${VALID_UUID}/../x`, `drive:${VALID_UUID.toUpperCase()}x`, 'http://app.example.test/a.png'])(
    'returns null for %s',
    (value) => {
      expect(resolveImageSrc(value)).toBeNull();
    },
  );
});

describe('isDriveUuid', () => {
  it('requires a v4 uuid', () => {
    expect(isDriveUuid(VALID_UUID)).toBe(true);
    expect(isDriveUuid('3f2b8c1e-9d4a-1e6b-8a1f-0c5d7e9b2a41')).toBe(false);
    expect(isDriveUuid('')).toBe(false);
  });
});
