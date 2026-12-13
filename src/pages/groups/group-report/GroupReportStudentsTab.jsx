/**
 * @file GroupReportStudentsTab.jsx
 * @description Zakładka „Uczestnicy” raportu grupy: sortowana, stronicowana tabela z wierszami otwierającymi szczegóły.
 */

import { useMemo, useState } from 'react';
import { AssetSvg, CurrencyDisplay, DataTable, InfoTooltip } from '../../../components/ui/index.js';
import { SVG_ICONS } from '../../../constants/svgIcons.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { STUDENTS_PAGE_SIZE } from './groupReportConstants.js';
import { formatLives, PERCENT_MAX, studentCompletionPercent } from './groupReportModel.js';

const COLUMNNAME__TEXTLABEL = { polish: 'Uczestnik', english: 'Participant' };
const COLUMNRANK__TEXTLABEL = { polish: 'Ranga', english: 'Rank' };
const COLUMNCURRENCY__TEXTLABEL = { polish: 'Waluta (zdobyto łącznie)', english: 'Currency (total earned)' };
const COLUMNLIVES__TEXTLABEL = { polish: 'Życia (utracone)', english: 'Lives (lost)' };
const COLUMNACTIVITIES__TEXTLABEL = { polish: 'Aktywności', english: 'Activities' };
const COLUMNBADGES__TEXTLABEL = { polish: 'Odznaki', english: 'Badges' };
const COLUMNITEMS__TEXTLABEL = { polish: 'Przedmioty (posiadane / kupione / użyte)', english: 'Items (owned / purchased / used)' };
const NORANK__TEXTLABEL = { polish: 'Bez rangi', english: 'No rank' };
const NOBADGES__TEXTLABEL = { polish: 'Brak odznak', english: 'No badges' };
const SECRETBADGE__TEXTLABEL = { polish: 'tajna odznaka', english: 'secret badge' };
const OPENDETAILS__TEXTLABEL = { polish: 'Pokaż szczegóły uczestnika', english: 'Show participant details' };
const PAGINATIONARIA__TEXTLABEL = { polish: 'Nawigacja stron uczestników', english: 'Participants pagination' };
const NOMATCH__TEXTLABEL = { polish: 'Brak uczestników spełniających filtry.', english: 'No participants match the filters.' };

function ownedItemsTotal(student) {
  return (student.items?.owned ?? []).reduce((sum, item) => sum + Number(item.quantity ?? 0), 0);
}

function fullName(student) {
  return [student.name, student.surname].filter(Boolean).join(' ');
}

/** Row that opens the student's detail modal on click. The factory keeps the component type stable. */
function createClickableRow(onOpen) {
  return function ClickableStudentRow({ row, rowIndex, columns }) {
    return (
      <tr className="data-table__row group-report__row" onClick={() => onOpen(row)}>
        {columns.map((column) => (
          <td key={column.key} className={['data-table__cell', column.cellClassName].filter(Boolean).join(' ')}>
            {column.render ? column.render(row, rowIndex) : String(row[column.key] ?? '')}
          </td>
        ))}
      </tr>
    );
  };
}

/**
 * @param {{
 *   students: Array<object>,
 *   group: { currencyEmoji: string, livesEnabled: boolean },
 *   onOpenStudent: (student: object) => void,
 *   isPrinting: boolean,
 * }} props
 */
export default function GroupReportStudentsTab({ students, group, onOpenStudent, isPrinting }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const renderRow = useMemo(() => createClickableRow(onOpenStudent), [onOpenStudent]);

  const columns = useMemo(() => {
    return [
      {
        key: 'name',
        label: COLUMNNAME__TEXTLABEL[LANGUAGE],
        accessor: (student) => `${student.surname ?? ''} ${student.name ?? ''}`,
        render: (student) => (
          <>
            <button
              type="button"
              className="group-report__name-btn"
              aria-label={`${OPENDETAILS__TEXTLABEL[LANGUAGE]}: ${fullName(student)}`}
              onClick={(event) => {
                event.stopPropagation();
                onOpenStudent(student);
              }}
            >
              {fullName(student)}
            </button>
            {student.nickname ? <span className="group-report__nickname"> @{student.nickname}</span> : null}
          </>
        ),
      },
      {
        key: 'rank',
        label: COLUMNRANK__TEXTLABEL[LANGUAGE],
        sort: 'number',
        accessor: (student) => student.rank?.requiredPoints ?? null,
        render: (student) => (
          <span className="group-report__rank">{student.rank?.name ?? NORANK__TEXTLABEL[LANGUAGE]}</span>
        ),
      },
      {
        key: 'currency',
        label: COLUMNCURRENCY__TEXTLABEL[LANGUAGE],
        sort: 'number',
        accessor: (student) => student.currency,
        render: (student) => (
          <span className="group-report__currency">
            <CurrencyDisplay amount={student.currency} symbol={group.currencyEmoji || undefined} size="sm" />
            <span className="group-report__muted"> ({student.totalEarned})</span>
          </span>
        ),
      },
      ...(group.livesEnabled
        ? [{
          key: 'lives',
          label: COLUMNLIVES__TEXTLABEL[LANGUAGE],
          sort: 'number',
          accessor: (student) => student.lives,
          render: (student) => formatLives(student.lives, student.livesLost),
        }]
        : []),
      {
        key: 'activities',
        label: COLUMNACTIVITIES__TEXTLABEL[LANGUAGE],
        sort: 'number',
        accessor: studentCompletionPercent,
        render: (student) => (
          <span className="group-report__progress-cell">
            <span>{student.activities?.completed ?? 0}/{student.activities?.total ?? 0}</span>
            <progress
              className="group-stats__progress group-report__progress"
              value={studentCompletionPercent(student)}
              max={PERCENT_MAX}
              aria-label={`${COLUMNACTIVITIES__TEXTLABEL[LANGUAGE]} ${fullName(student)}`}
            />
          </span>
        ),
      },
      {
        key: 'badges',
        label: COLUMNBADGES__TEXTLABEL[LANGUAGE],
        sort: 'number',
        accessor: (student) => (student.badges ?? []).length,
        render: (student) => {
          const badges = student.badges ?? [];
          const hasSecret = badges.some((badge) => badge.isSecret);
          const tooltipText = badges.length === 0
            ? NOBADGES__TEXTLABEL[LANGUAGE]
            : badges.map((badge) => (badge.isSecret ? `🔒 ${badge.name}` : badge.name)).join(', ');
          return (
            <InfoTooltip text={tooltipText}>
              <span className="group-report__badges">
                {badges.length}
                {hasSecret ? (
                  <AssetSvg
                    name={SVG_ICONS.status.lock}
                    className="group-report__lock"
                    width={14}
                    height={14}
                    alt={SECRETBADGE__TEXTLABEL[LANGUAGE]}
                  />
                ) : null}
              </span>
            </InfoTooltip>
          );
        },
      },
      {
        key: 'items',
        label: COLUMNITEMS__TEXTLABEL[LANGUAGE],
        sort: 'number',
        accessor: (student) => student.items?.purchasedCount ?? 0,
        render: (student) => (
          `${ownedItemsTotal(student)} / ${student.items?.purchasedCount ?? 0} / ${student.items?.usedCount ?? 0}`
        ),
      },
    ];
  }, [LANGUAGE, group.currencyEmoji, group.livesEnabled, onOpenStudent]);

  if (students.length === 0) {
    return <p className="group-report__empty">{NOMATCH__TEXTLABEL[LANGUAGE]}</p>;
  }

  return (
    <DataTable
      columns={columns}
      data={students}
      rowKey="accountId"
      tiebreakerKey="name"
      itemsPerPage={isPrinting ? students.length : STUDENTS_PAGE_SIZE}
      stickyHeader={!isPrinting}
      renderRow={renderRow}
      paginationAriaLabel={PAGINATIONARIA__TEXTLABEL[LANGUAGE]}
      className="group-report__table"
    />
  );
}
