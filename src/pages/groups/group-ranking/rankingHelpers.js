/**
 * @file rankingHelpers.js
 * @description Etykiety, formatowanie i pomocniki czasu dla systemu rankingowego.
 */

export const RANKING_CRITERION_OPTIONS = [
  {
    value: 'currency_target',
    category: 'target',
    label: 'Uzyskanie określonej liczby waluty',
    shortLabel: 'Cel: waluta',
    hint: 'Wygrywa pierwsza osoba (lub pierwsze 3), która osiągnie łączną zdobytą walutę.',
  },
  {
    value: 'rank_target',
    category: 'target',
    label: 'Uzyskanie wybranej rangi',
    shortLabel: 'Cel: ranga',
    hint: 'Wygrywa pierwsza osoba (lub pierwsze 3), która osiągnie wybraną rangę lub wyższą.',
  },
  {
    value: 'badges_target',
    category: 'target',
    label: 'Zdobycie określonej liczby odznak',
    shortLabel: 'Cel: odznaki',
    hint: 'Wygrywa pierwsza osoba (lub pierwsze 3), która zbierze wymaganą liczbę odznak.',
  },
  {
    value: 'activities_target',
    category: 'target',
    label: 'Zaliczenie określonej liczby aktywności',
    shortLabel: 'Cel: aktywności',
    hint: 'Wygrywa pierwsza osoba (lub pierwsze 3), która zaliczy wymaganą liczbę aktywności.',
  },
  {
    value: 'currency_race',
    category: 'race',
    label: 'Wyścig z czasem waluty',
    shortLabel: 'Wyścig czasowy: waluta',
    hint: 'Wygrywa osoba z najwyższą łączną zdobytą walutą w chwili zakończenia wyścigu.',
  },
  {
    value: 'rank_race',
    category: 'race',
    label: 'Wyścig z czasem rangi',
    shortLabel: 'Wyścig czasowy: ranga',
    hint: 'Wygrywa osoba z najwyższą rangą w chwili zakończenia wyścigu.',
  },
  {
    value: 'badges_race',
    category: 'race',
    label: 'Wyścig z czasem odznak',
    shortLabel: 'Wyścig czasowy: odznaki',
    hint: 'Wygrywa osoba z największą liczbą odznak w chwili zakończenia wyścigu.',
  },
  {
    value: 'activities_race',
    category: 'race',
    label: 'Wyścig z czasem aktywności',
    shortLabel: 'Wyścig czasowy: aktywności',
    hint: 'Wygrywa osoba z największą liczbą zaliczonych aktywności w chwili zakończenia wyścigu.',
  },
];

export const RANKING_TARGET_OPTIONS = RANKING_CRITERION_OPTIONS.filter((o) => o.category === 'target');
export const RANKING_TIME_RACE_OPTIONS = RANKING_CRITERION_OPTIONS.filter((o) => o.category === 'race');

/**
 * @param {string} criterionType
 * @returns {boolean}
 */
export function isTimeRaceCriterion(criterionType) {
  return criterionType.endsWith('_race');
}

/**
 * @param {string} criterionType
 * @returns {boolean}
 */
export function isCurrencyCriterion(criterionType) {
  return criterionType === 'currency_target' || criterionType === 'currency_race';
}

/**
 * @param {string} criterionType
 * @returns {boolean}
 */
export function isRankCriterion(criterionType) {
  return criterionType === 'rank_target' || criterionType === 'rank_race';
}

/**
 * @param {string} criterionType
 * @returns {string}
 */
export function getScoreColumnLabel(criterionType) {
  switch (criterionType) {
    case 'currency_target':
    case 'currency_race':
      return 'Zdobyta waluta';
    case 'rank_target':
    case 'rank_race':
      return 'Ranga';
    case 'badges_target':
    case 'badges_race':
      return 'Zdobyte odznaki';
    case 'activities_target':
    case 'activities_race':
      return 'Zaliczone aktywności';
    default:
      return 'Wynik';
  }
}

/**
 * @param {object} race
 * @param {string | null | undefined} currencyName
 * @returns {string}
 */
export function formatRaceCriterionText(race, currencyName) {
  const unit = currencyName?.trim() || 'waluty';
  switch (race?.criterionType) {
    case 'currency_target':
      return `Uzyskanie ${race.targetValue ?? 0} ${unit}`;
    case 'rank_target':
      return `Uzyskanie rangi: ${race.targetRankName || 'wybrana ranga'}`;
    case 'badges_target':
      return `Zdobycie ${race.targetValue ?? 0} odznak`;
    case 'activities_target':
      return `Zaliczenie ${race.targetValue ?? 0} aktywności`;
    case 'currency_race':
      return 'Wyścig z czasem: łączna zdobyta waluta';
    case 'rank_race':
      return 'Wyścig z czasem: najwyższa ranga';
    case 'badges_race':
      return 'Wyścig z czasem: liczba odznak';
    case 'activities_race':
      return 'Wyścig z czasem: liczba aktywności';
    default:
      return 'Wyścig grupowy';
  }
}

/**
 * @param {string} status
 * @returns {{ label: string, tone: string }}
 */
export function getRaceStatusMeta(status) {
  switch (status) {
    case 'scheduled':
      return { label: 'Zaplanowany', tone: 'scheduled' };
    case 'active':
      return { label: 'Aktywny', tone: 'active' };
    case 'finished_awarded':
      return { label: 'Zakończony z nagrodami', tone: 'finished' };
    case 'finished_no_rewards':
      return { label: 'Zakończony bez nagród', tone: 'muted' };
    default:
      return { label: status || 'Nieznany', tone: 'muted' };
  }
}

/**
 * @param {string | null | undefined} reason
 * @returns {string | null}
 */
export function formatFinishReason(reason) {
  switch (reason) {
    case 'criterion_reached':
      return 'Osiągnięto cel wyścigu';
    case 'time_ended':
      return 'Upłynął czas wyścigu';
    case 'manual_awarded':
      return 'Zakończony ręcznie z nagrodami';
    case 'manual_no_rewards':
      return 'Zakończony ręcznie bez nagród';
    default:
      return null;
  }
}

/**
 * @param {string | null | undefined} isoDate
 * @returns {string | null}
 */
export function formatRankingDateTime(isoDate) {
  if (!isoDate) {
    return null;
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toLocaleString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * @param {number} remainingMs
 * @returns {{ expired: boolean, days: number, hours: number, minutes: number, seconds: number, text: string }}
 */
export function formatCountdown(remainingMs) {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return {
      expired: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      text: '00:00:00',
    };
  }
  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  const text = days > 0
    ? `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return { expired: false, days, hours, minutes, seconds, text };
}

/**
 * @param {string | null | undefined} isoDate
 * @returns {string}
 */
export function toLocalDateTimeInput(isoDate) {
  if (!isoDate) {
    return '';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * @param {string} localValue
 * @returns {string | null}
 */
export function fromLocalDateTimeInput(localValue) {
  const trimmed = String(localValue ?? '').trim();
  if (!trimmed) {
    return null;
  }
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString();
}
