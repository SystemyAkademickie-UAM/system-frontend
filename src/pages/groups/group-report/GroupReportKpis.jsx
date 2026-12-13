/**
 * @file GroupReportKpis.jsx
 * @description Karty KPI raportu całej grupy (dane z `buildKpis`).
 */

import { useState } from 'react';
import { CurrencyDisplay } from '../../../components/ui/index.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { reportLocale } from './groupReportModel.js';

const KPISTUDENTS__TEXTLABEL = { polish: 'Uczestnicy', english: 'Participants' };
const KPICOMPLETION__TEXTLABEL = { polish: 'Średnie zaliczenie aktywności', english: 'Average activity completion' };
const KPIEARNED__TEXTLABEL = { polish: 'Zdobyta waluta (suma)', english: 'Currency earned (total)' };
const KPIEARNEDAVERAGE__TEXTLABEL = { polish: 'średnio na osobę', english: 'average per participant' };
const KPILIVES__TEXTLABEL = { polish: 'Średnia liczba żyć', english: 'Average lives' };
const KPILIVESLOST__TEXTLABEL = { polish: 'Utracone życia (łącznie)', english: 'Lives lost (total)' };
const KPIBADGES__TEXTLABEL = { polish: 'Przyznane odznaki', english: 'Badges awarded' };
const KPIITEMSPURCHASED__TEXTLABEL = { polish: 'Zakupione przedmioty', english: 'Items purchased' };
const KPIITEMSUSED__TEXTLABEL = { polish: 'Użyte przedmioty', english: 'Items used' };
const KPIARIA__TEXTLABEL = { polish: 'Podsumowanie raportu', english: 'Report summary' };

/**
 * @param {{ kpis: ReturnType<typeof import('./groupReportModel.js').buildKpis>, currencyEmoji: string, livesLabel: string }} props
 */
export default function GroupReportKpis({ kpis, currencyEmoji, livesLabel }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const numberFormat = new Intl.NumberFormat(reportLocale(LANGUAGE), { maximumFractionDigits: 1 });
  const format = (value) => numberFormat.format(value);

  return (
    <section className="group-stats__kpi-grid group-report__kpis" aria-label={KPIARIA__TEXTLABEL[LANGUAGE]}>
      <article className="group-stats__kpi-card" data-testid="kpi-students">
        <span className="group-stats__kpi-label">{KPISTUDENTS__TEXTLABEL[LANGUAGE]}</span>
        <strong className="group-stats__kpi-value">{format(kpis.studentsCount)}</strong>
      </article>
      <article className="group-stats__kpi-card" data-testid="kpi-completion">
        <span className="group-stats__kpi-label">{KPICOMPLETION__TEXTLABEL[LANGUAGE]}</span>
        <strong className="group-stats__kpi-value">{format(kpis.averageCompletionPercent)}%</strong>
      </article>
      <article className="group-stats__kpi-card" data-testid="kpi-earned">
        <span className="group-stats__kpi-label">{KPIEARNED__TEXTLABEL[LANGUAGE]}</span>
        <strong className="group-stats__kpi-value">
          <CurrencyDisplay amount={format(kpis.totalEarned)} symbol={currencyEmoji || undefined} size="md" />
        </strong>
        <span className="group-stats__kpi-meta">
          {format(kpis.averageEarned)} {KPIEARNEDAVERAGE__TEXTLABEL[LANGUAGE]}
        </span>
      </article>
      {kpis.livesEnabled ? (
        <>
          <article className="group-stats__kpi-card" data-testid="kpi-lives">
            <span className="group-stats__kpi-label">{livesLabel || KPILIVES__TEXTLABEL[LANGUAGE]}</span>
            <strong className="group-stats__kpi-value">{format(kpis.averageLives)}</strong>
            <span className="group-stats__kpi-meta">{KPILIVES__TEXTLABEL[LANGUAGE]}</span>
          </article>
          <article className="group-stats__kpi-card" data-testid="kpi-lives-lost">
            <span className="group-stats__kpi-label">{KPILIVESLOST__TEXTLABEL[LANGUAGE]}</span>
            <strong className="group-stats__kpi-value">{format(kpis.totalLivesLost)}</strong>
          </article>
        </>
      ) : null}
      <article className="group-stats__kpi-card" data-testid="kpi-badges">
        <span className="group-stats__kpi-label">{KPIBADGES__TEXTLABEL[LANGUAGE]}</span>
        <strong className="group-stats__kpi-value">{format(kpis.badgesAwarded)}</strong>
      </article>
      <article className="group-stats__kpi-card" data-testid="kpi-items">
        <span className="group-stats__kpi-label">{KPIITEMSPURCHASED__TEXTLABEL[LANGUAGE]}</span>
        <strong className="group-stats__kpi-value">{format(kpis.itemsPurchased)}</strong>
        <span className="group-stats__kpi-meta">
          {KPIITEMSUSED__TEXTLABEL[LANGUAGE]}: {format(kpis.itemsUsed)}
        </span>
      </article>
    </section>
  );
}
