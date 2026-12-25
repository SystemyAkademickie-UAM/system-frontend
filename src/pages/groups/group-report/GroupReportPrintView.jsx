/**
 * @file GroupReportPrintView.jsx
 * @description Widok wydruku raportu grupy (Drukuj / zapisz jako PDF): nagłówek, filtry słowami, KPI oraz sekcje
 * Uczestnicy, Aktywności i Sklep — wyłącznie semantyczne nagłówki i tabele, bez DataTable. Renderowany tylko podczas drukowania.
 */

import { useState } from 'react';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import GroupReportPrintActivities from './GroupReportPrintActivities.jsx';
import GroupReportPrintMatrix from './GroupReportPrintMatrix.jsx';
import GroupReportPrintParticipants from './GroupReportPrintParticipants.jsx';
import GroupReportPrintShop from './GroupReportPrintShop.jsx';
import GroupReportPrintStatistics from './GroupReportPrintStatistics.jsx';
import { PRINT_MAX_FRACTION_DIGITS } from './groupReportConstants.js';
import { NO_RANK_FILTER_VALUE, formatReportDateTime, reportLocale } from './groupReportModel.js';
import './GroupReportPrint.css';

const TITLE__TEXTLABEL = { polish: 'Raport grupy', english: 'Group report' };
const GENERATED__TEXTLABEL = { polish: 'Wygenerowano', english: 'Generated' };
const PARTICIPANTSCOUNT__TEXTLABEL = { polish: 'Uczestnicy', english: 'Participants' };
const OFCOUNT__TEXTLABEL = { polish: 'z', english: 'of' };
const FILTERS__TEXTLABEL = { polish: 'Filtry', english: 'Filters' };
const NOFILTERS__TEXTLABEL = { polish: 'brak (wszyscy uczestnicy)', english: 'none (all participants)' };
const FILTERSEARCH__TEXTLABEL = { polish: 'szukana fraza', english: 'search' };
const FILTERRANK__TEXTLABEL = { polish: 'ranga', english: 'rank' };
const FILTERNORANK__TEXTLABEL = { polish: 'bez rangi', english: 'no rank' };
const FILTERSTAGE__TEXTLABEL = { polish: 'etap', english: 'stage' };
const FILTERINCOMPLETE__TEXTLABEL = { polish: 'tylko z niezaliczonymi aktywnościami', english: 'only with incomplete activities' };
const KPISARIA__TEXTLABEL = { polish: 'Podsumowanie raportu', english: 'Report summary' };
const KPICOMPLETION__TEXTLABEL = { polish: 'Średnie zaliczenie aktywności', english: 'Average activity completion' };
const KPIEARNED__TEXTLABEL = { polish: 'Zdobyta waluta (suma)', english: 'Currency earned (total)' };
const KPIEARNEDAVERAGE__TEXTLABEL = { polish: 'średnio na osobę', english: 'average per participant' };
const KPILIVES__TEXTLABEL = { polish: 'Średnia liczba żyć', english: 'Average lives' };
const KPILIVESLOST__TEXTLABEL = { polish: 'Utracone życia (łącznie)', english: 'Lives lost (total)' };
const KPIBADGES__TEXTLABEL = { polish: 'Przyznane odznaki', english: 'Badges awarded' };
const KPIITEMSPURCHASED__TEXTLABEL = { polish: 'Zakupione przedmioty', english: 'Items purchased' };
const KPIITEMSUSED__TEXTLABEL = { polish: 'Użyte przedmioty', english: 'Items used' };

function describeFilters({ filters, ranks, stages }, language) {
  const parts = [];
  const query = filters.query.trim();
  if (query) {
    parts.push(`${FILTERSEARCH__TEXTLABEL[language]}: „${query}”`);
  }
  if (filters.rankId === NO_RANK_FILTER_VALUE) {
    parts.push(`${FILTERRANK__TEXTLABEL[language]}: ${FILTERNORANK__TEXTLABEL[language]}`);
  } else if (filters.rankId) {
    const rank = ranks.find((candidate) => String(candidate.id) === String(filters.rankId));
    parts.push(`${FILTERRANK__TEXTLABEL[language]}: ${rank?.name ?? filters.rankId}`);
  }
  if (filters.stageId) {
    const stage = stages.find((candidate) => String(candidate.id) === String(filters.stageId));
    parts.push(`${FILTERSTAGE__TEXTLABEL[language]}: ${stage?.name ?? filters.stageId}`);
  }
  if (filters.onlyIncomplete) {
    parts.push(FILTERINCOMPLETE__TEXTLABEL[language]);
  }
  return parts.length === 0 ? NOFILTERS__TEXTLABEL[language] : parts.join('; ');
}

/**
 * @param {{
 *   report: object,
 *   kpis: ReturnType<typeof import('./groupReportModel.js').buildKpis>,
 *   students: Array<object>,
 *   filters: { query: string, rankId: string, stageId: string, onlyIncomplete: boolean },
 *   ranks: Array<{ id: number, name: string }>,
 *   stages: Array<{ id: number, name: string }>,
 *   shop: { report: object | null, isLoading: boolean, error: string },
 *   showPurchaseLog: boolean,
 *   statistics: { stats: object | null, error: string },
 * }} props `students` are the already filtered participants
 */
export default function GroupReportPrintView({
  report,
  kpis,
  students,
  filters,
  ranks,
  stages,
  shop,
  showPurchaseLog,
  statistics,
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const numberFormat = new Intl.NumberFormat(reportLocale(LANGUAGE), { maximumFractionDigits: PRINT_MAX_FRACTION_DIGITS });
  const format = (value) => numberFormat.format(value);
  const { group } = report;
  const currencyName = group.currency || group.currencyEmoji || '';
  const generatedLabel = formatReportDateTime(report.generatedAt, LANGUAGE);

  const kpiCards = [
    { key: 'students', label: PARTICIPANTSCOUNT__TEXTLABEL[LANGUAGE], value: format(kpis.studentsCount) },
    { key: 'completion', label: KPICOMPLETION__TEXTLABEL[LANGUAGE], value: `${format(kpis.averageCompletionPercent)}%` },
    {
      key: 'earned',
      label: KPIEARNED__TEXTLABEL[LANGUAGE],
      value: `${format(kpis.totalEarned)} ${currencyName}`.trim(),
      meta: `${format(kpis.averageEarned)} ${KPIEARNEDAVERAGE__TEXTLABEL[LANGUAGE]}`,
    },
    ...(kpis.livesEnabled
      ? [
        { key: 'lives', label: group.livesLabel || KPILIVES__TEXTLABEL[LANGUAGE], value: format(kpis.averageLives), meta: KPILIVES__TEXTLABEL[LANGUAGE] },
        { key: 'lives-lost', label: KPILIVESLOST__TEXTLABEL[LANGUAGE], value: format(kpis.totalLivesLost) },
      ]
      : []),
    { key: 'badges', label: KPIBADGES__TEXTLABEL[LANGUAGE], value: format(kpis.badgesAwarded) },
    { key: 'items-purchased', label: KPIITEMSPURCHASED__TEXTLABEL[LANGUAGE], value: format(kpis.itemsPurchased) },
    { key: 'items-used', label: KPIITEMSUSED__TEXTLABEL[LANGUAGE], value: format(kpis.itemsUsed) },
  ];

  return (
    <div className="group-report-print" data-testid="group-report-print">
      <header className="group-report-print__header">
        <h1 className="group-report-print__title">{TITLE__TEXTLABEL[LANGUAGE]}: {group.name}</h1>
        <p className="group-report-print__meta">{GENERATED__TEXTLABEL[LANGUAGE]}: {generatedLabel}</p>
        <p className="group-report-print__meta">
          {FILTERS__TEXTLABEL[LANGUAGE]}: {describeFilters({ filters, ranks, stages }, LANGUAGE)}
        </p>
        <p className="group-report-print__meta">
          {PARTICIPANTSCOUNT__TEXTLABEL[LANGUAGE]}: {students.length} {OFCOUNT__TEXTLABEL[LANGUAGE]} {report.students.length}
        </p>
      </header>

      <ul className="group-report-print__kpis" aria-label={KPISARIA__TEXTLABEL[LANGUAGE]}>
        {kpiCards.map((card) => (
          <li key={card.key} className="group-report-print__kpi" data-testid={`print-kpi-${card.key}`}>
            <span className="group-report-print__kpi-label">{card.label}</span>
            <strong className="group-report-print__kpi-value">{card.value}</strong>
            {card.meta ? <span className="group-report-print__kpi-meta">{card.meta}</span> : null}
          </li>
        ))}
      </ul>

      <GroupReportPrintParticipants students={students} group={group} currencyName={currencyName} />
      <GroupReportPrintActivities report={report} students={students} stageId={filters.stageId} />
      <GroupReportPrintMatrix report={report} students={students} stageId={filters.stageId} />
      <GroupReportPrintShop shop={shop} showPurchaseLog={showPurchaseLog} currencyName={currencyName} />
      <GroupReportPrintStatistics statistics={statistics} />

      <footer className="group-report-print__footer">
        {group.name} · {generatedLabel}
      </footer>
    </div>
  );
}
