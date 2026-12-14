/**
 * @file groupReportModel.js
 * @description Czyste (bez Reacta) funkcje pomocnicze raportu całej grupy: KPI, filtrowanie i mapy aktywności.
 * Kontrakt danych: `GroupGamificationReport` (system-backend, group-gamification-report.types.ts).
 */

export const NO_RANK_FILTER_VALUE = 'none';
export const COMPLETED_STATUS = 'completed';

export const PERCENT_MAX = 100;
const ONE_DECIMAL_FACTOR = 10;
const EMPTY_LIST = Object.freeze([]);
const COMBINING_MARKS_PATTERN = /\p{M}/gu;
/** Letters that do not decompose under NFD but should match their ASCII form in search. */
const NON_DECOMPOSABLE_LETTERS = { 'ł': 'l', 'đ': 'd', 'ø': 'o' };
const NON_DECOMPOSABLE_PATTERN = /[łđø]/g;

const LOCALE_BY_LANGUAGE = { polish: 'pl-PL', english: 'en-US' };
const DEFAULT_LOCALE = 'pl-PL';

function toNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function listOf(value) {
  return Array.isArray(value) ? value : EMPTY_LIST;
}

/**
 * Lowercases text and strips diacritics so "Łukasz" matches "lukasz".
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeSearchText(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(COMBINING_MARKS_PATTERN, '')
    .replace(NON_DECOMPOSABLE_PATTERN, (letter) => NON_DECOMPOSABLE_LETTERS[letter]);
}

/**
 * Percentage 0–100 (rounded); 0 when there is nothing to complete.
 * @param {number} completed
 * @param {number} total
 * @returns {number}
 */
export function completionPercent(completed, total) {
  const safeTotal = toNumber(total);
  if (safeTotal <= 0) {
    return 0;
  }
  const percent = Math.round((toNumber(completed) / safeTotal) * PERCENT_MAX);
  return Math.min(PERCENT_MAX, Math.max(0, percent));
}

/**
 * @param {{ activities?: { completed?: number, total?: number } }} student
 * @returns {number}
 */
export function studentCompletionPercent(student) {
  return completionPercent(student?.activities?.completed, student?.activities?.total);
}

/**
 * Lives cell text: "3" or "3 (-1)" when some lives were lost.
 * @param {number} lives
 * @param {number} livesLost
 * @returns {string}
 */
export function formatLives(lives, livesLost) {
  const lost = toNumber(livesLost);
  const base = String(toNumber(lives));
  return lost > 0 ? `${base} (-${lost})` : base;
}

/**
 * @param {object | null | undefined} report
 * @returns {Array<object>}
 */
function studentsOf(report) {
  return listOf(report?.students);
}

/**
 * Aggregated KPI values for the header cards.
 * @param {object | null | undefined} report
 */
export function buildKpis(report) {
  const students = studentsOf(report);
  const studentsCount = students.length;
  const livesEnabled = Boolean(report?.group?.livesEnabled);

  const sum = (pick) => students.reduce((total, student) => total + toNumber(pick(student)), 0);
  const average = (total) => (studentsCount === 0 ? 0 : total / studentsCount);

  const totalEarned = sum((student) => student.totalEarned);
  const totalLives = sum((student) => student.lives);

  return {
    studentsCount,
    averageCompletionPercent: Math.round(average(sum(studentCompletionPercent))),
    totalEarned,
    averageEarned: Math.round(average(totalEarned)),
    livesEnabled,
    averageLives: livesEnabled ? Math.round(average(totalLives) * ONE_DECIMAL_FACTOR) / ONE_DECIMAL_FACTOR : 0,
    totalLivesLost: livesEnabled ? sum((student) => student.livesLost) : 0,
    badgesAwarded: sum((student) => listOf(student.badges).length),
    itemsPurchased: sum((student) => student.items?.purchasedCount),
    itemsUsed: sum((student) => student.items?.usedCount),
  };
}

/**
 * `activityId` → `{ activityId, status, completedAt, reward }`.
 * @param {object} student
 * @returns {Map<number, object>}
 */
export function studentActivityMap(student) {
  return new Map(listOf(student?.activities?.items).map((item) => [item.activityId, item]));
}

/**
 * Activity columns for the selected stage (all stages when `stageId` is empty).
 * Hidden activities are kept and flagged with `isVisible: false`.
 * @param {object | null | undefined} report
 * @param {number | string | null} [stageId]
 * @returns {Array<object>}
 */
export function visibleActivities(report, stageId = null) {
  const activities = listOf(report?.activities);
  if (stageId === null || stageId === undefined || stageId === '') {
    return activities;
  }
  return activities.filter((activity) => String(activity.stageId) === String(stageId));
}

/**
 * Distinct stages in column order.
 * @param {object | null | undefined} report
 * @returns {Array<{ id: number, name: string }>}
 */
export function listStages(report) {
  const stages = new Map();
  listOf(report?.activities).forEach((activity) => {
    if (!stages.has(activity.stageId)) {
      stages.set(activity.stageId, { id: activity.stageId, name: activity.stageName });
    }
  });
  return [...stages.values()];
}

/**
 * Distinct ranks held by students, ordered by required points.
 * @param {object | null | undefined} report
 * @returns {Array<{ id: number, name: string, requiredPoints: number }>}
 */
export function listRanks(report) {
  const ranks = new Map();
  studentsOf(report).forEach((student) => {
    if (student.rank && !ranks.has(student.rank.id)) {
      ranks.set(student.rank.id, student.rank);
    }
  });
  return [...ranks.values()].sort((left, right) => toNumber(left.requiredPoints) - toNumber(right.requiredPoints));
}

function hasIncompleteActivity(student, activities) {
  const completionMap = studentActivityMap(student);
  return activities.some((activity) => completionMap.get(activity.id)?.status !== COMPLETED_STATUS);
}

function matchesRank(student, rankId) {
  if (rankId === null || rankId === undefined || rankId === '') {
    return true;
  }
  if (rankId === NO_RANK_FILTER_VALUE) {
    return !student.rank;
  }
  return String(student.rank?.id) === String(rankId);
}

/**
 * @param {object | null | undefined} report
 * @param {{ query?: string, rankId?: number | string | null, stageId?: number | string | null, onlyIncomplete?: boolean }} [filters]
 * @returns {Array<object>}
 */
export function filterStudents(report, { query = '', rankId = null, stageId = null, onlyIncomplete = false } = {}) {
  const normalizedQuery = normalizeSearchText(query).trim();
  const stageActivities = visibleActivities(report, stageId);
  const hasStageFilter = stageId !== null && stageId !== undefined && stageId !== '';

  return studentsOf(report).filter((student) => {
    if (!matchesRank(student, rankId)) {
      return false;
    }

    if (normalizedQuery) {
      const haystack = normalizeSearchText(
        [student.name, student.surname, student.nickname, student.email].filter(Boolean).join(' '),
      );
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    if (!onlyIncomplete) {
      return true;
    }
    if (hasStageFilter) {
      return hasIncompleteActivity(student, stageActivities);
    }
    return toNumber(student.activities?.completed) < toNumber(student.activities?.total);
  });
}

/**
 * Number of students who completed each activity (single pass, `activityId` → count).
 * @param {Array<object>} students
 * @param {Array<{ id: number }>} activities
 * @returns {Map<number, number>}
 */
export function activityCompletionCounts(students, activities) {
  const completedCounts = new Map(activities.map((activity) => [activity.id, 0]));
  students.forEach((student) => {
    studentActivityMap(student).forEach((item, activityId) => {
      if (item.status === COMPLETED_STATUS && completedCounts.has(activityId)) {
        completedCounts.set(activityId, completedCounts.get(activityId) + 1);
      }
    });
  });
  return completedCounts;
}

/**
 * Completion % per activity across the given students (`activityId` → percent).
 * @param {Array<object>} students
 * @param {Array<{ id: number }>} activities
 * @returns {Map<number, number>}
 */
export function activityCompletionPercents(students, activities) {
  return new Map(
    [...activityCompletionCounts(students, activities)]
      .map(([activityId, count]) => [activityId, completionPercent(count, students.length)]),
  );
}

/**
 * Activities grouped by stage with the student's result attached (for the detail modal).
 * @param {object | null | undefined} report
 * @param {object} student
 * @returns {Array<{ stageId: number, stageName: string, rows: Array<{ activity: object, result: object | null }> }>}
 */
export function groupStudentActivitiesByStage(report, student) {
  const completionMap = studentActivityMap(student);
  return listStages(report).map((stage) => ({
    stageId: stage.id,
    stageName: stage.name,
    rows: visibleActivities(report, stage.id).map((activity) => ({
      activity,
      result: completionMap.get(activity.id) ?? null,
    })),
  }));
}

/**
 * @param {string} language `polish` | `english`
 * @returns {string} BCP 47 locale for `Intl`
 */
export function reportLocale(language) {
  return LOCALE_BY_LANGUAGE[language] ?? DEFAULT_LOCALE;
}

/**
 * Short localized date + time; empty string for missing or invalid input.
 * @param {string | null | undefined} isoDate
 * @param {string} language
 * @returns {string}
 */
export function formatReportDateTime(isoDate, language) {
  if (!isoDate) {
    return '';
  }
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return parsed.toLocaleString(reportLocale(language), { dateStyle: 'short', timeStyle: 'short' });
}
