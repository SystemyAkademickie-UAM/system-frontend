import { describe, expect, it } from 'vitest';
import {
  formatCountdown,
  formatRaceCriterionText,
  isTimeRaceCriterion,
} from './rankingHelpers.js';

describe('rankingHelpers', () => {
  it('formats countdown with days and zero-padding', () => {
    expect(formatCountdown(0)).toEqual({
      expired: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      text: '00:00:00',
    });

    const ms = (2 * 86_400 + 3 * 3600 + 5 * 60 + 9) * 1000;
    expect(formatCountdown(ms).text).toBe('2d 03:05:09');
    expect(formatCountdown(65_000).text).toBe('00:01:05');
  });

  it('distinguishes target criteria from time-based races', () => {
    expect(isTimeRaceCriterion('currency_race')).toBe(true);
    expect(isTimeRaceCriterion('activities_race')).toBe(true);
    expect(isTimeRaceCriterion('currency_target')).toBe(false);
    expect(isTimeRaceCriterion('rank_target')).toBe(false);
  });

  it('formats criterion labels in Polish', () => {
    expect(formatRaceCriterionText({ criterionType: 'currency_target', targetValue: 500 }, 'Monety')).toBe(
      'Uzyskanie 500 Monety',
    );
    expect(formatRaceCriterionText({ criterionType: 'rank_target', targetRankName: 'Mistrz' })).toBe(
      'Uzyskanie rangi: Mistrz',
    );
    expect(formatRaceCriterionText({ criterionType: 'badges_target', targetValue: 4 })).toBe(
      'Zdobycie 4 odznak',
    );
    expect(formatRaceCriterionText({ criterionType: 'activities_race' })).toBe(
      'Wyścig z czasem: liczba aktywności',
    );
  });
});
