/**
 * @file GroupReportPrintParticipants.jsx
 * @description Sekcja „Uczestnicy” wydruku raportu grupy: zwykła tabela z nazwami odznak i procentami zapisanymi tekstem.
 */

import { useState } from 'react';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { formatLives, reportLocale, studentCompletionPercent } from './groupReportModel.js';

const TITLE__TEXTLABEL = { polish: 'Uczestnicy', english: 'Participants' };
const COLUMNNUMBER__TEXTLABEL = { polish: '#', english: '#' };
const COLUMNNAME__TEXTLABEL = { polish: 'Uczestnik', english: 'Participant' };
const COLUMNRANK__TEXTLABEL = { polish: 'Ranga', english: 'Rank' };
const COLUMNCURRENCY__TEXTLABEL = { polish: 'Waluta (zdobyto łącznie)', english: 'Currency (total earned)' };
const COLUMNLIVES__TEXTLABEL = { polish: 'Życia (utracone)', english: 'Lives (lost)' };
const COLUMNACTIVITIES__TEXTLABEL = { polish: 'Aktywności', english: 'Activities' };
const COLUMNBADGES__TEXTLABEL = { polish: 'Odznaki', english: 'Badges' };
const COLUMNITEMS__TEXTLABEL = { polish: 'Przedmioty (posiadane / kupione / użyte)', english: 'Items (owned / purchased / used)' };
const NORANK__TEXTLABEL = { polish: 'Bez rangi', english: 'No rank' };
const SECRETBADGE__TEXTLABEL = { polish: 'tajna', english: 'secret' };
const NOMATCH__TEXTLABEL = { polish: 'Brak uczestników spełniających filtry.', english: 'No participants match the filters.' };
const EMPTYVALUE = '—';

/** Column widths in percent; the lives column is dropped (and its share given to badges) when lives are disabled. */
const COLUMN_WIDTHS_PERCENT = { number: 4, name: 18, rank: 11, currency: 11, lives: 8, activities: 12, badges: 24, items: 12 };

function fullName(student) {
  return [student.name, student.surname].filter(Boolean).join(' ');
}

function ownedItemsTotal(student) {
  return (student.items?.owned ?? []).reduce((sum, item) => sum + Number(item.quantity ?? 0), 0);
}

/**
 * @param {{ students: Array<object>, group: { livesEnabled: boolean }, currencyName: string }} props
 */
export default function GroupReportPrintParticipants({ students, group, currencyName }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const numberFormat = new Intl.NumberFormat(reportLocale(LANGUAGE));
  const widths = group.livesEnabled
    ? COLUMN_WIDTHS_PERCENT
    : { ...COLUMN_WIDTHS_PERCENT, lives: 0, badges: COLUMN_WIDTHS_PERCENT.badges + COLUMN_WIDTHS_PERCENT.lives };

  const badgesText = (student) => {
    const badges = student.badges ?? [];
    if (badges.length === 0) {
      return EMPTYVALUE;
    }
    const names = badges
      .map((badge) => (badge.isSecret ? `${badge.name} (${SECRETBADGE__TEXTLABEL[LANGUAGE]})` : badge.name))
      .join(', ');
    return `${badges.length}: ${names}`;
  };

  return (
    <section className="group-report-print__section" aria-labelledby="group-report-print-participants">
      <h2 id="group-report-print-participants">{TITLE__TEXTLABEL[LANGUAGE]}</h2>
      {students.length === 0 ? (
        <p>{NOMATCH__TEXTLABEL[LANGUAGE]}</p>
      ) : (
        <table className="group-report-print__table">
          <colgroup>
            <col style={{ width: `${widths.number}%` }} />
            <col style={{ width: `${widths.name}%` }} />
            <col style={{ width: `${widths.rank}%` }} />
            <col style={{ width: `${widths.currency}%` }} />
            {group.livesEnabled ? <col style={{ width: `${widths.lives}%` }} /> : null}
            <col style={{ width: `${widths.activities}%` }} />
            <col style={{ width: `${widths.badges}%` }} />
            <col style={{ width: `${widths.items}%` }} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="group-report-print__nowrap">{COLUMNNUMBER__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNNAME__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNRANK__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNCURRENCY__TEXTLABEL[LANGUAGE]}{currencyName ? ` [${currencyName}]` : ''}</th>
              {group.livesEnabled ? <th scope="col">{COLUMNLIVES__TEXTLABEL[LANGUAGE]}</th> : null}
              <th scope="col">{COLUMNACTIVITIES__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNBADGES__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNITEMS__TEXTLABEL[LANGUAGE]}</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student, index) => (
              <tr key={student.accountId}>
                <td>{index + 1}</td>
                <th scope="row">
                  {fullName(student)}
                  {student.nickname ? <span className="group-report-print__muted"> @{student.nickname}</span> : null}
                </th>
                <td>{student.rank?.name ?? NORANK__TEXTLABEL[LANGUAGE]}</td>
                <td>{numberFormat.format(student.currency ?? 0)} / {numberFormat.format(student.totalEarned ?? 0)}</td>
                {group.livesEnabled ? <td>{formatLives(student.lives, student.livesLost)}</td> : null}
                <td>
                  {student.activities?.completed ?? 0}/{student.activities?.total ?? 0} ({studentCompletionPercent(student)}%)
                </td>
                <td>{badgesText(student)}</td>
                <td>{ownedItemsTotal(student)} / {student.items?.purchasedCount ?? 0} / {student.items?.usedCount ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
