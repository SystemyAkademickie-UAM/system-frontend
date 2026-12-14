/**
 * @file reportFilename.js
 * @description Nazwa pliku raportu budowana po stronie przeglądarki — używana tylko wtedy, gdy nagłówek
 * `Content-Disposition` jest nieczytelny. Reguły MUSZĄ być identyczne z backendem
 * (`report-filename.util.ts`, docs/reports.md): ten sam slug, ta sama data w Europe/Warsaw, te same słowa typów.
 * Wektory testowe: `reportFilename.fixture.js` (kopia tabeli z `report-filename.util.spec.ts`).
 */

export const REPORT_TIME_ZONE = 'Europe/Warsaw';
export const REPORT_SLUG_MAX_LENGTH = 40;
export const REPORT_FILENAME_MAX_LENGTH = 120;

export const REPORT_TYPE = Object.freeze({
  gamification: 'gamification',
  shop: 'shop',
  completions: 'completions',
  stage: 'stage',
  participant: 'participant',
});

export const REPORT_LANG = Object.freeze({ pl: 'pl', en: 'en' });

const LANG_BY_LANGUAGE = { polish: REPORT_LANG.pl, english: REPORT_LANG.en };

const REPORT_WORD = {
  [REPORT_LANG.pl]: 'raport',
  [REPORT_LANG.en]: 'report',
};

const TYPE_WORD = {
  [REPORT_LANG.pl]: {
    [REPORT_TYPE.gamification]: 'grupa',
    [REPORT_TYPE.shop]: 'sklep',
    [REPORT_TYPE.completions]: 'zaliczenia',
    [REPORT_TYPE.stage]: 'etap',
    [REPORT_TYPE.participant]: 'uczestnik',
  },
  [REPORT_LANG.en]: {
    [REPORT_TYPE.gamification]: 'group',
    [REPORT_TYPE.shop]: 'shop',
    [REPORT_TYPE.completions]: 'completions',
    [REPORT_TYPE.stage]: 'stage',
    [REPORT_TYPE.participant]: 'participant',
  },
};

/** Letters that NFKD does not turn into ASCII. */
const SLUG_LETTER_MAP = {
  'ł': 'l',
  'Ł': 'l',
  'ø': 'o',
  'Ø': 'o',
  'đ': 'd',
  'Đ': 'd',
  'ß': 'ss',
  'æ': 'ae',
  'Æ': 'ae',
  'œ': 'oe',
  'Œ': 'oe',
};

const SLUG_LETTER_PATTERN = /[łŁøØđĐßæÆœŒ]/g;
const COMBINING_MARKS = /\p{M}/gu;
const NON_SLUG_RUN = /[^a-z0-9]+/g;
const EDGE_HYPHENS = /^-+|-+$/g;
const TRAILING_HYPHENS = /-+$/g;
const FILENAME_FORBIDDEN = /[\\/:*?"<>|\u0000-\u001f]/g;
const LEADING_DOTS = /^\.+/;
const GROUP_SLUG_FALLBACK_PREFIX = 'group';

/**
 * @param {string} language `polish` | `english` (value of `READLANGUAGECOOKIE`)
 * @returns {'pl' | 'en'} backend `lang` query value; Polish is the default
 */
export function toReportLang(language) {
  return LANG_BY_LANGUAGE[language] ?? REPORT_LANG.pl;
}

function limitSlug(slug) {
  if (slug.length <= REPORT_SLUG_MAX_LENGTH) {
    return slug;
  }
  const window = slug.slice(0, REPORT_SLUG_MAX_LENGTH);
  const hyphenAt = window.lastIndexOf('-');
  const cut = hyphenAt > 0 ? window.slice(0, hyphenAt) : window;
  return cut.replace(TRAILING_HYPHENS, '');
}

/**
 * @param {string} value
 * @returns {string} ASCII slug, at most {@link REPORT_SLUG_MAX_LENGTH} characters, possibly empty
 */
export function slugifyReportSegment(value) {
  const decomposed = String(value ?? '').normalize('NFKD').replace(COMBINING_MARKS, '');
  const mapped = decomposed.replace(SLUG_LETTER_PATTERN, (letter) => SLUG_LETTER_MAP[letter] ?? letter);
  const hyphenated = mapped.toLowerCase().replace(NON_SLUG_RUN, '-').replace(EDGE_HYPHENS, '');
  return limitSlug(hyphenated);
}

/**
 * @param {string | Date} generatedAt
 * @returns {string} `YYYY-MM-DD` in {@link REPORT_TIME_ZONE}
 */
export function formatReportDate(generatedAt) {
  const date = generatedAt instanceof Date ? generatedAt : new Date(generatedAt);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: REPORT_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const pick = (type) => parts.find((part) => part.type === type)?.value;
  const year = pick('year');
  const month = pick('month');
  const day = pick('day');
  if (year === undefined || month === undefined || day === undefined) {
    throw new Error(`Cannot format report date for ${String(generatedAt)}`);
  }
  return `${year}-${month}-${day}`;
}

function participantSlug({ nickname, surname }) {
  const fromNickname = slugifyReportSegment(nickname ?? '');
  return fromNickname.length > 0 ? fromNickname : slugifyReportSegment(surname ?? '');
}

function buildTypeSegment(lang, type, extra = {}) {
  const typeWord = TYPE_WORD[lang][type];
  if (type === REPORT_TYPE.stage) {
    const stageSlug = slugifyReportSegment(extra.stageName ?? '');
    return `${typeWord}-${stageSlug.length > 0 ? stageSlug : String(extra.stageId ?? '')}`;
  }
  if (type === REPORT_TYPE.participant) {
    const personSlug = participantSlug(extra);
    return `${typeWord}-${personSlug.length > 0 ? personSlug : String(extra.participantId ?? '')}`;
  }
  return typeWord;
}

function fitReportFilename(name) {
  const cleaned = name.replace(FILENAME_FORBIDDEN, '').replace(LEADING_DOTS, '');
  if (cleaned.length <= REPORT_FILENAME_MAX_LENGTH) {
    return cleaned;
  }
  const dot = cleaned.lastIndexOf('.');
  if (dot <= 0) {
    return cleaned.slice(0, REPORT_FILENAME_MAX_LENGTH);
  }
  const extension = cleaned.slice(dot);
  const room = REPORT_FILENAME_MAX_LENGTH - extension.length;
  if (room <= 0) {
    return cleaned.slice(0, REPORT_FILENAME_MAX_LENGTH);
  }
  return `${cleaned.slice(0, room).replace(TRAILING_HYPHENS, '')}${extension}`;
}

/**
 * `<raport|report>-<type>-<group-slug>-<YYYY-MM-DD>.<ext>` — identical to the backend rule.
 *
 * @param {{
 *   lang?: 'pl' | 'en',
 *   type: string,
 *   groupName?: string,
 *   groupId: string | number,
 *   generatedAt: string | Date,
 *   extension: string,
 *   extra?: { stageName?: string, stageId?: string | number, nickname?: string, surname?: string, participantId?: string | number },
 * }} input
 * @returns {string}
 */
export function buildReportFilename({ lang = REPORT_LANG.pl, type, groupName = '', groupId, generatedAt, extension, extra }) {
  const typeSegment = buildTypeSegment(lang, type, extra);
  const groupSlug = slugifyReportSegment(groupName) || `${GROUP_SLUG_FALLBACK_PREFIX}-${groupId}`;
  const safeExtension = String(extension ?? '').replace(FILENAME_FORBIDDEN, '').replace(LEADING_DOTS, '');
  return fitReportFilename(
    `${REPORT_WORD[lang]}-${typeSegment}-${groupSlug}-${formatReportDate(generatedAt)}.${safeExtension}`,
  );
}
