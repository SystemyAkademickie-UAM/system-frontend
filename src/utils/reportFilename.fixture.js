/**
 * @file reportFilename.fixture.js
 * @description Wektory testowe nazw plików raportów. Kopia tabel z backendu
 * (`report-filename.util.spec.ts`, docs/reports.md) — oba repozytoria muszą pozostać zsynchronizowane.
 * Zmiana wektora = zmiana testu w obu repozytoriach.
 */

export const GENERATED_AT = '2026-12-14T10:00:00.000Z';

/** [input, expected slug] */
export const SLUG_VECTORS = [
  ['Łódź', 'lodz'],
  ['Żaneta Łękawska-Śródka', 'zaneta-lekawska-srodka'],
  ['Zażółć gęślą jaźń', 'zazolc-gesla-jazn'],
  ['Łódź — Grupa 3/B', 'lodz-grupa-3-b'],
  ['æœøđß', 'aeoeodss'],
  ['Hello 😀 world', 'hello-world'],
  ['!!!', ''],
  ['../etc', 'etc'],
  ['say "hi"', 'say-hi'],
  ['hello...', 'hello'],
  ['  --Already-- ', 'already'],
];

/** [generatedAt, expected Warsaw date] */
export const WARSAW_DATE_VECTORS = [
  ['2026-12-13T23:30:00Z', '2026-12-14'],
  ['2026-12-13T22:30:00Z', '2026-12-13'],
  ['2026-07-14T22:30:00Z', '2026-07-15'],
  ['2026-07-14T21:30:00Z', '2026-07-14'],
];

/** Type segment per language for group "EfeF", stage "Wprowadzenie", participant nickname "Żaneta". */
export const TYPE_SEGMENT_VECTORS = {
  pl: {
    gamification: 'grupa',
    shop: 'sklep',
    completions: 'zaliczenia',
    stage: 'etap-wprowadzenie',
    participant: 'uczestnik-zaneta',
  },
  en: {
    gamification: 'group',
    shop: 'shop',
    completions: 'completions',
    stage: 'stage-wprowadzenie',
    participant: 'participant-zaneta',
  },
};

export const FIXTURE_EXTRA = {
  stageName: 'Wprowadzenie',
  stageId: 3,
  nickname: 'Żaneta',
  surname: 'Kowalski',
  participantId: 9,
};

/** [description, input, expected name] */
export const NAME_VECTORS = [
  [
    'group example',
    { lang: 'pl', type: 'gamification', groupName: 'efef', groupId: 100007, generatedAt: GENERATED_AT, extension: 'pdf' },
    'raport-grupa-efef-2026-12-14.pdf',
  ],
  [
    'shop example',
    { lang: 'en', type: 'shop', groupName: 'efef', groupId: 100007, generatedAt: GENERATED_AT, extension: 'xml' },
    'report-shop-efef-2026-12-14.xml',
  ],
  [
    'stage example',
    {
      lang: 'pl', type: 'stage', groupName: 'efef', groupId: 100007, generatedAt: GENERATED_AT, extension: 'csv',
      extra: { stageName: 'Wprowadzenie', stageId: 4 },
    },
    'raport-etap-wprowadzenie-efef-2026-12-14.csv',
  ],
  [
    'missing lang defaults to Polish, empty group slug falls back to the public group id',
    { type: 'gamification', groupName: '!!!', groupId: 100007, generatedAt: GENERATED_AT, extension: 'csv' },
    'raport-grupa-group-100007-2026-12-14.csv',
  ],
  [
    'empty stage slug falls back to the stage id',
    {
      lang: 'en', type: 'stage', groupName: 'efef', groupId: 100007, generatedAt: GENERATED_AT, extension: 'pdf',
      extra: { stageName: '@@@', stageId: 8 },
    },
    'report-stage-8-efef-2026-12-14.pdf',
  ],
  [
    'participant falls back from nickname to surname',
    {
      lang: 'pl', type: 'participant', groupName: 'efef', groupId: 100007, generatedAt: GENERATED_AT, extension: 'csv',
      extra: { nickname: '😀', surname: 'Łękawska', participantId: 9 },
    },
    'raport-uczestnik-lekawska-efef-2026-12-14.csv',
  ],
  [
    'participant falls back to the account id',
    {
      lang: 'en', type: 'participant', groupName: 'efef', groupId: 100007, generatedAt: GENERATED_AT, extension: 'json',
      extra: { nickname: '!!!', surname: '???', participantId: 15 },
    },
    'report-participant-15-efef-2026-12-14.json',
  ],
  [
    'date taken in Warsaw near midnight',
    { lang: 'pl', type: 'gamification', groupName: 'efef', groupId: 100007, generatedAt: '2026-12-13T23:30:00Z', extension: 'pdf' },
    'raport-grupa-efef-2026-12-14.pdf',
  ],
];

export const LANGS = ['pl', 'en'];
export const TYPES = ['gamification', 'shop', 'completions', 'stage', 'participant'];
export const EXTENSIONS = ['csv', 'json', 'xml', 'pdf'];
