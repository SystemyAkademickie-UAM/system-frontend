import { describe, expect, it } from 'vitest';
import {
  computeExpiryDate,
  CUSTOM_UNIT,
  LIFETIME_ERROR,
  LIFETIME_MODE,
  parseCustomLifetime,
  resolveTtlMinutes,
} from './joinTokenLifetime.js';

describe('parseCustomLifetime', () => {
  it('rejects 4 minutes and accepts 5 minutes', () => {
    expect(parseCustomLifetime('4', CUSTOM_UNIT.minutes)).toEqual({ ok: false, error: LIFETIME_ERROR.tooShort });
    expect(parseCustomLifetime('5', CUSTOM_UNIT.minutes)).toEqual({ ok: true, minutes: 5 });
  });

  it('accepts 365 days and rejects 366 days', () => {
    expect(parseCustomLifetime('365', CUSTOM_UNIT.days)).toEqual({ ok: true, minutes: 525_600 });
    expect(parseCustomLifetime('366', CUSTOM_UNIT.days)).toEqual({ ok: false, error: LIFETIME_ERROR.tooLong });
  });

  it('converts hours and rejects empty, zero and fractional-minute input', () => {
    expect(parseCustomLifetime('2', CUSTOM_UNIT.hours)).toEqual({ ok: true, minutes: 120 });
    expect(parseCustomLifetime('', CUSTOM_UNIT.minutes).ok).toBe(false);
    expect(parseCustomLifetime('0', CUSTOM_UNIT.minutes).ok).toBe(false);
    expect(parseCustomLifetime('1.5', CUSTOM_UNIT.minutes)).toEqual({ ok: false, error: LIFETIME_ERROR.invalid });
  });
});

describe('resolveTtlMinutes', () => {
  const base = { customValue: '90', customUnit: CUSTOM_UNIT.minutes };

  it.each([
    [LIFETIME_MODE.hours24, 1440],
    [LIFETIME_MODE.hours72, 4320],
    [LIFETIME_MODE.custom, 90],
    [LIFETIME_MODE.never, null],
  ])('maps %s to %s', (mode, expected) => {
    expect(resolveTtlMinutes({ ...base, mode })).toEqual({ ok: true, ttlMinutes: expected });
  });
});

describe('computeExpiryDate', () => {
  it('adds the lifetime to now', () => {
    expect(computeExpiryDate(60, 0).getTime()).toBe(3_600_000);
  });
});
