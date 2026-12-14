/**
 * @file formatStorageSize.test.js
 * @description Tests for the storage size formatting helpers.
 */

import { describe, expect, it } from 'vitest';
import { formatMegabytesNumber, formatStorageSize } from './formatStorageSize.js';

const MB = 1024 * 1024;

describe('formatStorageSize', () => {
  it('uses MB, KB and B with the language decimal separator', () => {
    expect(formatStorageSize(42 * MB, 'polish')).toBe('42 MB');
    expect(formatStorageSize(3.1 * MB, 'polish')).toBe('3,1 MB');
    expect(formatStorageSize(3.1 * MB, 'english')).toBe('3.1 MB');
    expect(formatStorageSize(420 * 1024, 'english')).toBe('420 KB');
    expect(formatStorageSize(512, 'english')).toBe('512 B');
  });

  it('returns 0 B for empty or invalid sizes', () => {
    expect(formatStorageSize(0, 'polish')).toBe('0 B');
    expect(formatStorageSize(Number.NaN, 'polish')).toBe('0 B');
    expect(formatStorageSize(undefined, 'polish')).toBe('0 B');
  });

  it('formats a bare megabyte number', () => {
    expect(formatMegabytesNumber(100 * MB, 'polish')).toBe('100');
    expect(formatMegabytesNumber(2.4 * MB, 'polish')).toBe('2,4');
  });
});
