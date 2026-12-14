import { describe, expect, it } from 'vitest';
import {
  REPORT_FILENAME_MAX_LENGTH,
  REPORT_SLUG_MAX_LENGTH,
  buildReportFilename,
  formatReportDate,
  slugifyReportSegment,
  toReportLang,
} from './reportFilename.js';
import {
  EXTENSIONS,
  FIXTURE_EXTRA,
  GENERATED_AT,
  LANGS,
  NAME_VECTORS,
  SLUG_VECTORS,
  TYPES,
  TYPE_SEGMENT_VECTORS,
  WARSAW_DATE_VECTORS,
} from './reportFilename.fixture.js';

const FORBIDDEN_FILENAME = /[\\/:*?"<>|\u0000-\u001f]/;
const LONG_GROUP_SLUG_REPEAT = 12;
const OVERLONG_SLUG_LENGTH = 80;
const OVERLONG_EXTENSION_LENGTH = 200;

describe('slugifyReportSegment (backend vectors)', () => {
  it.each(SLUG_VECTORS)('slugs %j to %j', (input, expected) => {
    expect(slugifyReportSegment(input)).toBe(expected);
  });

  it('cuts a very long slug on a hyphen and never past the maximum', () => {
    const long = `${'abcd-'.repeat(LONG_GROUP_SLUG_REPEAT)}tail`;
    const slug = slugifyReportSegment(long);
    expect(slug.length).toBeLessThanOrEqual(REPORT_SLUG_MAX_LENGTH);
    expect(slug.endsWith('-')).toBe(false);
    expect(long.startsWith(slug)).toBe(true);
    expect(slugifyReportSegment('a'.repeat(OVERLONG_SLUG_LENGTH))).toBe('a'.repeat(REPORT_SLUG_MAX_LENGTH));
  });
});

describe('formatReportDate (Europe/Warsaw)', () => {
  it.each(WARSAW_DATE_VECTORS)('dates %s as %s', (generatedAt, expected) => {
    expect(formatReportDate(generatedAt)).toBe(expected);
  });
});

describe('buildReportFilename (backend vectors)', () => {
  const combinations = LANGS.flatMap((lang) => TYPES.flatMap((type) => EXTENSIONS.map((extension) => [lang, type, extension])));

  it.each(combinations)('names %s %s .%s', (lang, type, extension) => {
    const name = buildReportFilename({
      lang,
      type,
      groupName: 'EfeF',
      groupId: 100007,
      generatedAt: GENERATED_AT,
      extension,
      extra: FIXTURE_EXTRA,
    });
    const word = lang === 'pl' ? 'raport' : 'report';
    expect(name).toBe(`${word}-${TYPE_SEGMENT_VECTORS[lang][type]}-efef-2026-12-14.${extension}`);
    expect(name.length).toBeLessThanOrEqual(REPORT_FILENAME_MAX_LENGTH);
    expect(name).not.toMatch(FORBIDDEN_FILENAME);
    expect(name.startsWith('.')).toBe(false);
  });

  it.each(NAME_VECTORS)('%s', (_description, input, expected) => {
    expect(buildReportFilename(input)).toBe(expected);
  });

  it('keeps the file name within 120 characters and strips forbidden characters', () => {
    const name = buildReportFilename({
      lang: 'en',
      type: 'completions',
      groupName: '../etc:passwd',
      groupId: 100007,
      generatedAt: GENERATED_AT,
      extension: `${'x'.repeat(OVERLONG_EXTENSION_LENGTH)}.pdf`,
    });
    expect(name.length).toBeLessThanOrEqual(REPORT_FILENAME_MAX_LENGTH);
    expect(name).not.toMatch(FORBIDDEN_FILENAME);
    expect(name.includes('..')).toBe(false);
  });

  it('gives a group named "Łódź — Grupa 3/B" a clean ASCII name', () => {
    const name = buildReportFilename({
      lang: 'pl',
      type: 'gamification',
      groupName: 'Łódź — Grupa 3/B',
      groupId: 1,
      generatedAt: GENERATED_AT,
      extension: 'pdf',
    });
    expect(name).toBe('raport-grupa-lodz-grupa-3-b-2026-12-14.pdf');
  });
});

describe('toReportLang', () => {
  it('maps the UI language to the backend lang and defaults to Polish', () => {
    expect(toReportLang('polish')).toBe('pl');
    expect(toReportLang('english')).toBe('en');
    expect(toReportLang('klingon')).toBe('pl');
  });
});
