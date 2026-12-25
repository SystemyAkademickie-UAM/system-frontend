/**
 * @file GroupReportPrintStatistics.jsx
 * @description Sekcja statystyk grupy na wydruku — te same dane co zakładka Statystyki.
 */

import { useState } from 'react';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { PRINT_MAX_FRACTION_DIGITS } from './groupReportConstants.js';
import { reportLocale } from './groupReportModel.js';

const TITLE__TEXTLABEL = { polish: 'Statystyki grupy', english: 'Group statistics' };
const UNAVAILABLE__TEXTLABEL = { polish: 'Statystyki niedostępne', english: 'Statistics unavailable' };
const MEMBERS__TEXTLABEL = { polish: 'Uczestnicy', english: 'Members' };
const ENROLLED__TEXTLABEL = { polish: 'Zapisani', english: 'Enrolled' };
const ACTIVE7__TEXTLABEL = { polish: 'Aktywni (7 dni)', english: 'Active last 7 days' };
const ACTIVE30__TEXTLABEL = { polish: 'Aktywni (30 dni)', english: 'Active last 30 days' };
const POSTS__TEXTLABEL = { polish: 'Wpisy', english: 'Posts' };
const CURRENCY__TEXTLABEL = { polish: 'Waluta', english: 'Currency' };
const EARNED__TEXTLABEL = { polish: 'Zdobyte', english: 'Earned' };
const BALANCE__TEXTLABEL = { polish: 'Saldo', english: 'Balance' };
const SPENT__TEXTLABEL = { polish: 'Wydane', english: 'Spent' };
const BADGES__TEXTLABEL = { polish: 'Odznaki', english: 'Badges' };
const BADGESEARNED__TEXTLABEL = { polish: 'Przyznane', english: 'Earned' };
const TIER__TEXTLABEL = { polish: 'Poziom', english: 'Tier' };
const AVAILABLE__TEXTLABEL = { polish: 'Dostępne', english: 'Available' };
const SHOP__TEXTLABEL = { polish: 'Sklep', english: 'Shop' };
const PURCHASES__TEXTLABEL = { polish: 'Zakupy', english: 'Purchases' };
const RANK__TEXTLABEL = { polish: 'Ranga', english: 'Rank' };
const STUDENTS__TEXTLABEL = { polish: 'Uczestnicy', english: 'Students' };
const STAGE__TEXTLABEL = { polish: 'Etap', english: 'Stage' };
const ACTIVITIESCOUNT__TEXTLABEL = { polish: 'Aktywności', english: 'Activities' };
const COMPLETIONS__TEXTLABEL = { polish: 'Zaliczenia', english: 'Completions' };
const LIVES__TEXTLABEL = { polish: 'Życia', english: 'Lives' };
const AVERAGE__TEXTLABEL = { polish: 'Średnie', english: 'Average' };
const ZERO__TEXTLABEL = { polish: 'Zero żyć', english: 'Zero lives' };

/**
 * @param {{ statistics: { stats: object | null, error: string } }} props
 */
export default function GroupReportPrintStatistics({ statistics }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const numberFormat = new Intl.NumberFormat(reportLocale(LANGUAGE), { maximumFractionDigits: PRINT_MAX_FRACTION_DIGITS });
  const format = (value) => numberFormat.format(value ?? 0);
  const stats = statistics?.stats;

  return (
    <section className="group-report-print__section" aria-labelledby="group-report-print-statistics">
      <h2 id="group-report-print-statistics">{TITLE__TEXTLABEL[LANGUAGE]}</h2>
      {!stats ? (
        <p data-testid="print-statistics-notice">{UNAVAILABLE__TEXTLABEL[LANGUAGE]}</p>
      ) : (
        <>
          <table className="group-report-print__table">
            <thead>
              <tr>
                <th scope="col">{MEMBERS__TEXTLABEL[LANGUAGE]}</th>
                <th scope="col">{ENROLLED__TEXTLABEL[LANGUAGE]}</th>
                <th scope="col">{ACTIVE7__TEXTLABEL[LANGUAGE]}</th>
                <th scope="col">{ACTIVE30__TEXTLABEL[LANGUAGE]}</th>
                <th scope="col">{POSTS__TEXTLABEL[LANGUAGE]}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{MEMBERS__TEXTLABEL[LANGUAGE]}</th>
                <td>{format(stats.members?.enrolledStudents)}</td>
                <td>{format(stats.members?.activeLast7Days)}</td>
                <td>{format(stats.members?.activeLast30Days)}</td>
                <td>{format(stats.members?.postsPublished)}</td>
              </tr>
            </tbody>
          </table>
          <table className="group-report-print__table">
            <thead>
              <tr>
                <th scope="col">{CURRENCY__TEXTLABEL[LANGUAGE]}</th>
                <th scope="col">{EARNED__TEXTLABEL[LANGUAGE]}</th>
                <th scope="col">{BALANCE__TEXTLABEL[LANGUAGE]}</th>
                <th scope="col">{SPENT__TEXTLABEL[LANGUAGE]}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{CURRENCY__TEXTLABEL[LANGUAGE]}</th>
                <td>{format(stats.currency?.totalEarned)}</td>
                <td>{format(stats.currency?.totalCurrentBalance)}</td>
                <td>{format(stats.currency?.totalSpent)}</td>
              </tr>
            </tbody>
          </table>
          <p>
            {BADGES__TEXTLABEL[LANGUAGE]}: {format(stats.badges?.totalEarned)} {BADGESEARNED__TEXTLABEL[LANGUAGE]}.
            {' '}
            {SHOP__TEXTLABEL[LANGUAGE]}: {format(stats.shop?.totalPurchased)} {PURCHASES__TEXTLABEL[LANGUAGE]}.
            {' '}
            {LIVES__TEXTLABEL[LANGUAGE]}: {AVERAGE__TEXTLABEL[LANGUAGE]} {format(stats.lives?.averageLives)},
            {' '}
            {ZERO__TEXTLABEL[LANGUAGE]} {format(stats.lives?.studentsWithZeroLives)}.
          </p>
          {(stats.badges?.byTier ?? []).length > 0 ? (
            <table className="group-report-print__table">
              <thead>
                <tr>
                  <th scope="col">{TIER__TEXTLABEL[LANGUAGE]}</th>
                  <th scope="col">{AVAILABLE__TEXTLABEL[LANGUAGE]}</th>
                  <th scope="col">{BADGESEARNED__TEXTLABEL[LANGUAGE]}</th>
                </tr>
              </thead>
              <tbody>
                {stats.badges.byTier.map((tier) => (
                  <tr key={tier.tierId}>
                    <th scope="row">{tier.tierName}</th>
                    <td>{format(tier.availableCount)}</td>
                    <td>{format(tier.earnedCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {(stats.activities?.stageBreakdown ?? []).length > 0 ? (
            <table className="group-report-print__table">
              <thead>
                <tr>
                  <th scope="col">{STAGE__TEXTLABEL[LANGUAGE]}</th>
                  <th scope="col">{ACTIVITIESCOUNT__TEXTLABEL[LANGUAGE]}</th>
                  <th scope="col">{COMPLETIONS__TEXTLABEL[LANGUAGE]}</th>
                </tr>
              </thead>
              <tbody>
                {stats.activities.stageBreakdown.map((stage) => (
                  <tr key={stage.stageId}>
                    <th scope="row">{stage.name}</th>
                    <td>{format(stage.activitiesCount)}</td>
                    <td>{format(stage.completionsCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {(stats.ranks?.distribution ?? []).length > 0 ? (
            <table className="group-report-print__table">
              <thead>
                <tr>
                  <th scope="col">{RANK__TEXTLABEL[LANGUAGE]}</th>
                  <th scope="col">{STUDENTS__TEXTLABEL[LANGUAGE]}</th>
                </tr>
              </thead>
              <tbody>
                {stats.ranks.distribution.map((rank) => (
                  <tr key={rank.rankId}>
                    <th scope="row">{rank.name}</th>
                    <td>{format(rank.studentsCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </>
      )}
    </section>
  );
}
