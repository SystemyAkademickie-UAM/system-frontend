import { describe, expect, it } from 'vitest';

import {
  CODE_ROW_KIND,
  CODE_STATUS_INACTIVE,
  buildGroupCodeRows,
  formatCodeExpiry,
  formatRowUses,
  isRowActive,
  matchesSearch,
  resolveRowExpiryTimestamp,
  resolveRowStatus,
  resolveRowTitle,
  resolveRowUseCount,
} from './groupCodeRows.js';

const CODE = { id: 1, code: 'AbC123', isActive: true, expiresAt: '2099-01-01T12:00:00.000Z', maxUses: 5, useCount: 2 };
const INACTIVE_CODE = { id: 2, code: 'ZZ9999', isActive: false, expiresAt: null, maxUses: null, useCount: 0 };
const TOKEN = {
  id: 1, token: 'x', label: 'Wykład 1', status: 'active', neverExpires: false,
  expiresAt: '2099-02-01T12:00:00.000Z', maxUses: 30, useCount: 4,
};
const NEVER_TOKEN = {
  id: 2, token: 'y', label: null, status: 'revoked', neverExpires: true, expiresAt: null, maxUses: null, useCount: 0,
};

const asRow = (kind, source) => ({ rowId: `${kind}:${source.id}`, kind, source });

describe('buildGroupCodeRows', () => {
  it('merges both lists without key collision when ids overlap', () => {
    const rows = buildGroupCodeRows([CODE, INACTIVE_CODE], [TOKEN, NEVER_TOKEN]);

    expect(rows.map((row) => row.rowId)).toEqual(['code:1', 'code:2', 'qr:1', 'qr:2']);
    expect(new Set(rows.map((row) => row.rowId)).size).toBe(rows.length);
  });

  it('puts regular codes first, then QR tokens, each in API order', () => {
    const rows = buildGroupCodeRows([INACTIVE_CODE, CODE], [NEVER_TOKEN, TOKEN]);

    expect(rows.map((row) => `${row.kind}:${row.source.id}`)).toEqual(['code:2', 'code:1', 'qr:2', 'qr:1']);
    expect(rows[0].source).toBe(INACTIVE_CODE);
  });

  it('handles empty lists', () => {
    expect(buildGroupCodeRows([], [])).toEqual([]);
    expect(buildGroupCodeRows([CODE], [])).toHaveLength(1);
    expect(buildGroupCodeRows([], [TOKEN])[0].kind).toBe(CODE_ROW_KIND.qr);
  });
});

describe('resolveRowStatus', () => {
  it('maps regular codes to active / inactive', () => {
    expect(resolveRowStatus(asRow('code', CODE))).toBe('active');
    expect(resolveRowStatus(asRow('code', INACTIVE_CODE))).toBe(CODE_STATUS_INACTIVE);
  });

  it('maps QR tokens to their status, defaulting to active', () => {
    expect(resolveRowStatus(asRow('qr', NEVER_TOKEN))).toBe('revoked');
    expect(resolveRowStatus(asRow('qr', { ...TOKEN, status: undefined }))).toBe('active');
    expect(isRowActive(asRow('qr', TOKEN))).toBe(true);
    expect(isRowActive(asRow('qr', NEVER_TOKEN))).toBe(false);
    expect(isRowActive(asRow('code', INACTIVE_CODE))).toBe(false);
  });
});

describe('resolveRowTitle', () => {
  it('returns the code text or the label with a language-specific fallback', () => {
    expect(resolveRowTitle(asRow('code', CODE), 'polish')).toBe('AbC123');
    expect(resolveRowTitle(asRow('qr', TOKEN), 'polish')).toBe('Wykład 1');
    expect(resolveRowTitle(asRow('qr', NEVER_TOKEN), 'polish')).toBe('Kod QR');
    expect(resolveRowTitle(asRow('qr', NEVER_TOKEN), 'english')).toBe('QR code');
  });
});

describe('expiry and uses accessors', () => {
  it('returns a timestamp for finite expiry and null for no expiry', () => {
    expect(resolveRowExpiryTimestamp(asRow('code', CODE))).toBe(new Date(CODE.expiresAt).getTime());
    expect(resolveRowExpiryTimestamp(asRow('qr', TOKEN))).toBe(new Date(TOKEN.expiresAt).getTime());
    expect(resolveRowExpiryTimestamp(asRow('code', INACTIVE_CODE))).toBeNull();
    expect(resolveRowExpiryTimestamp(asRow('qr', NEVER_TOKEN))).toBeNull();
    expect(resolveRowExpiryTimestamp(asRow('code', { ...CODE, expiresAt: '' }))).toBeNull();
    expect(resolveRowExpiryTimestamp(asRow('code', { ...CODE, expiresAt: 'not-a-date' }))).toBeNull();
  });

  it('never treats neverExpires tokens as having a timestamp even if expiresAt is set', () => {
    expect(resolveRowExpiryTimestamp(asRow('qr', { ...TOKEN, neverExpires: true }))).toBeNull();
  });

  it('formats a regular code expiry with "Brak" when empty', () => {
    expect(formatCodeExpiry(null)).toBe('Brak');
    expect(formatCodeExpiry('')).toBe('Brak');
    expect(formatCodeExpiry(CODE.expiresAt)).toBe(new Date(CODE.expiresAt).toLocaleString('pl-PL'));
  });

  it('formats uses with ∞ for null limits', () => {
    expect(formatRowUses(asRow('code', CODE))).toBe('2 / 5');
    expect(formatRowUses(asRow('qr', TOKEN))).toBe('4 / 30');
    expect(formatRowUses(asRow('code', INACTIVE_CODE))).toBe('0 / ∞');
    expect(formatRowUses(asRow('qr', NEVER_TOKEN))).toBe('0 / ∞');
    expect(resolveRowUseCount(asRow('qr', TOKEN))).toBe(4);
  });
});

describe('matchesSearch', () => {
  it('matches a regular code by its text, case-insensitively', () => {
    expect(matchesSearch(asRow('code', CODE), 'abc1', 'polish')).toBe(true);
    expect(matchesSearch(asRow('code', CODE), 'zz', 'polish')).toBe(false);
  });

  it('does not match regular codes by the word "qr" or by a label', () => {
    expect(matchesSearch(asRow('code', CODE), 'qr', 'polish')).toBe(false);
  });

  it('matches QR rows by label, fallback text and the word "qr"', () => {
    expect(matchesSearch(asRow('qr', TOKEN), 'wykład', 'polish')).toBe(true);
    expect(matchesSearch(asRow('qr', TOKEN), 'QR', 'polish')).toBe(true);
    expect(matchesSearch(asRow('qr', NEVER_TOKEN), 'kod qr', 'polish')).toBe(true);
    expect(matchesSearch(asRow('qr', NEVER_TOKEN), 'qr code', 'english')).toBe(true);
    expect(matchesSearch(asRow('qr', TOKEN), 'nieistniejące', 'polish')).toBe(false);
  });

  it('trims the query and treats an empty one as a match', () => {
    expect(matchesSearch(asRow('code', CODE), '  abc123  ', 'polish')).toBe(true);
    expect(matchesSearch(asRow('qr', TOKEN), '   ', 'polish')).toBe(true);
  });
});
