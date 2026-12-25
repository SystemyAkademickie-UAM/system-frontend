/**
 * @file GroupReportPrintMatrix.jsx
 * @description Macierz zaliczeń na wydruku, w blokach po 14 kolumn aktywności (jak PDF).
 */

import { useMemo, useState } from 'react';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { PRINT_MATRIX_COLUMN_LIMIT } from './groupReportConstants.js';
import { COMPLETED_STATUS, completionPercent } from './groupReportModel.js';

const TITLE__TEXTLABEL = { polish: 'Macierz zaliczeń', english: 'Completion matrix' };
const PARTICIPANT__TEXTLABEL = { polish: 'Uczestnik', english: 'Participant' };
const PERCENT__TEXTLABEL = { polish: '%', english: '%' };
const NOACTIVITIES__TEXTLABEL = { polish: 'Brak aktywności.', english: 'No activities.' };
const COMPLETED_MARK = 'X';
const MISSING_MARK = '-';

function personLabel(student) {
  const fullName = `${student.surname ?? ''} ${student.name ?? ''}`.trim();
  if (student.nickname && student.nickname !== fullName) {
    return `${fullName} (${student.nickname})`;
  }
  return fullName;
}

function isCompleted(student, activityId) {
  return (student.activities?.items ?? []).some(
    (item) => item.activityId === activityId && item.status === COMPLETED_STATUS,
  );
}

/**
 * @param {{ report: object, students: Array<object>, stageId: string }} props
 */
export default function GroupReportPrintMatrix({ report, students, stageId }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const activities = useMemo(() => {
    const all = report.activities ?? [];
    if (!stageId) {
      return all;
    }
    return all.filter((activity) => String(activity.stageId) === String(stageId));
  }, [report, stageId]);

  if (activities.length === 0) {
    return (
      <section className="group-report-print__section" aria-labelledby="group-report-print-matrix">
        <h2 id="group-report-print-matrix">{TITLE__TEXTLABEL[LANGUAGE]}</h2>
        <p>{NOACTIVITIES__TEXTLABEL[LANGUAGE]}</p>
      </section>
    );
  }

  const blocks = [];
  for (let start = 0; start < activities.length; start += PRINT_MATRIX_COLUMN_LIMIT) {
    blocks.push(activities.slice(start, start + PRINT_MATRIX_COLUMN_LIMIT));
  }

  return (
    <section className="group-report-print__section" aria-labelledby="group-report-print-matrix">
      <h2 id="group-report-print-matrix">{TITLE__TEXTLABEL[LANGUAGE]}</h2>
      {blocks.map((slice, blockIndex) => (
        <table key={slice.map((activity) => activity.id).join('-')} className="group-report-print__table">
          <thead>
            <tr>
              <th scope="col">{PARTICIPANT__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{PERCENT__TEXTLABEL[LANGUAGE]}</th>
              {slice.map((activity, index) => (
                <th key={activity.id} scope="col" title={`${activity.stageName} › ${activity.name}`}>
                  A{blockIndex * PRINT_MATRIX_COLUMN_LIMIT + index + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.accountId}>
                <th scope="row">{personLabel(student)}</th>
                <td>{completionPercent(student.activities?.completed ?? 0, student.activities?.total ?? 0)}%</td>
                {slice.map((activity) => (
                  <td key={activity.id}>{isCompleted(student, activity.id) ? COMPLETED_MARK : MISSING_MARK}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </section>
  );
}
