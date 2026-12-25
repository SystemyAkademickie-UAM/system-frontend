/**
 * @file reportCatalog.js
 * @description Jedyny katalog typów raportów grupy: etykiety, podpowiedzi, wymagany parametr i domyślny format.
 * Używany przez centrum raportów (ToolsContent); ścieżki API są w `services/groupReports.api.js`.
 */

import { REPORT_FORMAT } from '../../../services/groupReports.api.js';
import { REPORT_TYPE } from '../../../utils/reportFilename.js';

/** Which picker a report needs before it can be downloaded. */
export const REPORT_PARAM = Object.freeze({
  stage: 'stage',
  participant: 'participant',
});

export const REPORT_TAB_QUERY_KEY = 'tab';
export const REPORT_PRINT_QUERY_KEY = 'print';
export const REPORT_PRINT_QUERY_VALUE = '1';
export const REPORT_SHOP_TAB_QUERY_VALUE = 'shop';

/**
 * `canPrint`: the group report can open the print view. Other types are download-only.
 */
export const REPORT_CATALOG = [
  {
    id: REPORT_TYPE.gamification,
    label: { polish: 'Raport grupy', english: 'Group report' },
    hint: {
      polish: 'Uczestnicy, rangi, waluta, życia, aktywności, odznaki, przedmioty, sklep i statystyki w jednym raporcie.',
      english: 'Participants, ranks, currency, lives, activities, badges, items, shop and statistics in one report.',
    },
    param: null,
    defaultFormat: REPORT_FORMAT.pdf,
    canPrint: true,
  },
  {
    id: REPORT_TYPE.shop,
    label: { polish: 'Raport sklepu', english: 'Shop report' },
    hint: {
      polish: 'Przedmioty, zakupy, użycia i przychód sklepu grupy.',
      english: 'Items, purchases, uses and revenue of the group shop.',
    },
    param: null,
    defaultFormat: REPORT_FORMAT.pdf,
    canPrint: false,
  },
  {
    id: REPORT_TYPE.completions,
    label: { polish: 'Raport zaliczeń', english: 'Completions report' },
    hint: {
      polish: 'Macierz zaliczeń wszystkich uczestników we wszystkich etapach.',
      english: 'Completion matrix of all participants across all stages.',
    },
    param: null,
    defaultFormat: REPORT_FORMAT.pdf,
    canPrint: false,
  },
  {
    id: REPORT_TYPE.stage,
    label: { polish: 'Raport etapu', english: 'Stage report' },
    hint: {
      polish: 'Wszyscy uczestnicy i aktywności z wybranego etapu.',
      english: 'All participants and activities of the selected stage.',
    },
    param: REPORT_PARAM.stage,
    defaultFormat: REPORT_FORMAT.pdf,
    canPrint: false,
  },
  {
    id: REPORT_TYPE.participant,
    label: { polish: 'Raport uczestnika', english: 'Participant report' },
    hint: {
      polish: 'Postęp wybranej osoby we wszystkich etapach.',
      english: 'Progress of the selected participant across all stages.',
    },
    param: REPORT_PARAM.participant,
    defaultFormat: REPORT_FORMAT.pdf,
    canPrint: false,
  },
];
