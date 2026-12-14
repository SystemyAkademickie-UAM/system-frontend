import { describe, expect, it } from 'vitest';
import {
  activityCompletionCounts,
  activityCompletionPercents,
  buildKpis,
  completionPercent,
  filterStudents,
  formatLives,
  groupStudentActivitiesByStage,
  listRanks,
  listStages,
  NO_RANK_FILTER_VALUE,
  normalizeSearchText,
  studentActivityMap,
  visibleActivities,
} from './groupReportModel.js';
import { buildGamificationReportFixture } from './groupReportFixture.js';

const report = buildGamificationReportFixture();
const names = (students) => students.map((student) => student.nickname);

describe('completionPercent', () => {
  it('rounds and guards divide-by-zero', () => {
    expect(completionPercent(1, 3)).toBe(33);
    expect(completionPercent(0, 0)).toBe(0);
    expect(completionPercent(5, 0)).toBe(0);
    expect(completionPercent(9, 3)).toBe(100);
    expect(completionPercent(undefined, undefined)).toBe(0);
  });
});

describe('formatLives', () => {
  it('shows lost lives only when positive', () => {
    expect(formatLives(3, 0)).toBe('3');
    expect(formatLives(2, 1)).toBe('2 (-1)');
    expect(formatLives(undefined, undefined)).toBe('0');
  });
});

describe('normalizeSearchText', () => {
  it('ignores case and Polish diacritics', () => {
    expect(normalizeSearchText('ŁUKASZ Żółć')).toBe('lukasz zolc');
  });
});

describe('buildKpis', () => {
  it('aggregates the fixture', () => {
    const kpis = buildKpis(report);
    expect(kpis.studentsCount).toBe(3);
    expect(kpis.averageCompletionPercent).toBe(Math.round((67 + 100 + 0) / 3));
    expect(kpis.totalEarned).toBe(70);
    expect(kpis.averageEarned).toBe(23);
    expect(kpis.livesEnabled).toBe(true);
    expect(kpis.averageLives).toBe(1.7);
    expect(kpis.totalLivesLost).toBe(1);
    expect(kpis.badgesAwarded).toBe(3);
    expect(kpis.itemsPurchased).toBe(2);
    expect(kpis.itemsUsed).toBe(1);
  });

  it('hides lives KPIs when lives are disabled', () => {
    const kpis = buildKpis({ ...report, group: { ...report.group, livesEnabled: false } });
    expect(kpis.livesEnabled).toBe(false);
    expect(kpis.averageLives).toBe(0);
    expect(kpis.totalLivesLost).toBe(0);
  });

  it('handles an empty group and a missing report', () => {
    expect(buildKpis({ ...report, students: [] })).toMatchObject({
      studentsCount: 0,
      averageCompletionPercent: 0,
      totalEarned: 0,
      averageEarned: 0,
      badgesAwarded: 0,
    });
    expect(buildKpis(null).studentsCount).toBe(0);
  });

  it('treats a student without stats as zeros', () => {
    const kpis = buildKpis({ ...report, students: [{ accountId: 9, name: 'X' }] });
    expect(kpis).toMatchObject({ studentsCount: 1, totalEarned: 0, badgesAwarded: 0, itemsPurchased: 0 });
  });
});

describe('visibleActivities / listStages / listRanks', () => {
  it('returns all activities (hidden flagged) or those of one stage', () => {
    expect(visibleActivities(report)).toHaveLength(3);
    expect(visibleActivities(report, 1).map((activity) => activity.id)).toEqual([11, 12]);
    expect(visibleActivities(report, '2')[0].isVisible).toBe(false);
  });

  it('handles no activities and no ranks', () => {
    const empty = { ...report, activities: [], students: report.students.map((student) => ({ ...student, rank: null })) };
    expect(visibleActivities(empty)).toEqual([]);
    expect(listStages(empty)).toEqual([]);
    expect(listRanks(empty)).toEqual([]);
  });

  it('lists distinct stages and ranks ordered by threshold', () => {
    expect(listStages(report)).toEqual([
      { id: 1, name: 'Etap 1' },
      { id: 2, name: 'Etap 2' },
    ]);
    expect(listRanks(report).map((rank) => rank.id)).toEqual([1, 2]);
  });
});

describe('studentActivityMap', () => {
  it('maps activityId to item and tolerates missing items', () => {
    expect(studentActivityMap(report.students[0]).get(12).status).toBe('completed');
    expect(studentActivityMap(report.students[2]).size).toBe(0);
    expect(studentActivityMap(undefined).size).toBe(0);
  });
});

describe('filterStudents', () => {
  it('returns everyone without filters', () => {
    expect(filterStudents(report)).toHaveLength(3);
  });

  it('matches name, surname, nickname and email ignoring case and diacritics', () => {
    expect(names(filterStudents(report, { query: 'lukasz' }))).toEqual(['lukasz_z']);
    expect(names(filterStudents(report, { query: 'ZOLC' }))).toEqual(['lukasz_z']);
    expect(names(filterStudents(report, { query: 'KOWALSKA' }))).toEqual(['ania']);
    expect(names(filterStudents(report, { query: 'ania' }))).toEqual(['ania']);
    expect(names(filterStudents(report, { query: 'zero@example' }))).toEqual(['zero']);
    expect(filterStudents(report, { query: 'nikt' })).toEqual([]);
  });

  it('filters by rank, including students without a rank', () => {
    expect(names(filterStudents(report, { rankId: 2 }))).toEqual(['lukasz_z']);
    expect(names(filterStudents(report, { rankId: '1' }))).toEqual(['ania']);
    expect(names(filterStudents(report, { rankId: NO_RANK_FILTER_VALUE }))).toEqual(['zero']);
  });

  it('filters students with incomplete activities, optionally within one stage', () => {
    expect(names(filterStudents(report, { onlyIncomplete: true }))).toEqual(['lukasz_z', 'zero']);
    expect(names(filterStudents(report, { onlyIncomplete: true, stageId: 1 }))).toEqual(['zero']);
    expect(names(filterStudents(report, { onlyIncomplete: true, stageId: 2 }))).toEqual(['lukasz_z', 'zero']);
  });

  it('handles an empty group', () => {
    expect(filterStudents({ ...report, students: [] }, { query: 'a' })).toEqual([]);
    expect(filterStudents(null)).toEqual([]);
  });
});

describe('activityCompletionPercents / groupStudentActivitiesByStage', () => {
  it('computes per-column completion', () => {
    const percents = activityCompletionPercents(report.students, report.activities);
    expect(percents.get(11)).toBe(67);
    expect(percents.get(12)).toBe(67);
    expect(percents.get(21)).toBe(33);
    expect(activityCompletionPercents([], report.activities).get(11)).toBe(0);
  });

  it('counts completions per column', () => {
    const counts = activityCompletionCounts(report.students, report.activities);
    expect([...counts]).toEqual([[11, 2], [12, 2], [21, 1]]);
  });

  it('groups a student results by stage', () => {
    const groups = groupStudentActivitiesByStage(report, report.students[2]);
    expect(groups.map((group) => group.stageName)).toEqual(['Etap 1', 'Etap 2']);
    expect(groups[0].rows.every((row) => row.result === null)).toBe(true);
  });
});
