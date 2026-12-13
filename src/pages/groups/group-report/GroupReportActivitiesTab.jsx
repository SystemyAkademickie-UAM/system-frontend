/**
 * @file GroupReportActivitiesTab.jsx
 * @description Zakładka „Aktywności”: macierz uczestnicy × aktywności wybranych etapów z procentem zaliczeń w stopce.
 */

import { useMemo, useState } from 'react';
import { InfoTooltip, Pagination } from '../../../components/ui/index.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { MATRIX_PAGE_SIZE } from './groupReportConstants.js';
import {
  activityCompletionPercents,
  COMPLETED_STATUS,
  studentActivityMap,
  visibleActivities,
} from './groupReportModel.js';

const PARTICIPANTHEADER__TEXTLABEL = { polish: 'Uczestnik', english: 'Participant' };
const COMPLETEDCELL__TEXTLABEL = { polish: 'Zaliczone', english: 'Completed' };
const NOTCOMPLETEDCELL__TEXTLABEL = { polish: 'Niezaliczone', english: 'Not completed' };
const HIDDENACTIVITY__TEXTLABEL = { polish: 'ukryta', english: 'hidden' };
const HIDDENACTIVITYHINT__TEXTLABEL = { polish: 'Aktywność ukryta dla uczestników', english: 'Activity hidden from participants' };
const REWARDLABEL__TEXTLABEL = { polish: 'Nagroda', english: 'Reward' };
const COMPLETIONFOOTER__TEXTLABEL = { polish: 'Zaliczenia (%)', english: 'Completion (%)' };
const NOACTIVITIES__TEXTLABEL = { polish: 'Brak aktywności w tej grupie (lub w wybranym etapie).', english: 'No activities in this group (or in the selected stage).' };
const NOSTUDENTS__TEXTLABEL = { polish: 'Brak uczestników spełniających filtry.', english: 'No participants match the filters.' };
const MATRIXARIA__TEXTLABEL = { polish: 'Macierz zaliczeń aktywności', english: 'Activity completion matrix' };
const PAGINATIONARIA__TEXTLABEL = { polish: 'Nawigacja stron macierzy', english: 'Matrix pagination' };

/**
 * @param {{ report: object, students: Array<object>, stageId: string, isPrinting: boolean }} props
 */
export default function GroupReportActivitiesTab({ report, students, stageId, isPrinting }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const [page, setPage] = useState(1);

  const activities = useMemo(() => visibleActivities(report, stageId), [report, stageId]);
  const completionByActivity = useMemo(() => activityCompletionPercents(students, activities), [students, activities]);
  const completionMaps = useMemo(
    () => new Map(students.map((student) => [student.accountId, studentActivityMap(student)])),
    [students],
  );

  if (activities.length === 0) {
    return <p className="group-report__empty">{NOACTIVITIES__TEXTLABEL[LANGUAGE]}</p>;
  }
  if (students.length === 0) {
    return <p className="group-report__empty">{NOSTUDENTS__TEXTLABEL[LANGUAGE]}</p>;
  }

  const totalPages = Math.max(1, Math.ceil(students.length / MATRIX_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStudents = isPrinting
    ? students
    : students.slice((currentPage - 1) * MATRIX_PAGE_SIZE, currentPage * MATRIX_PAGE_SIZE);

  return (
    <>
      <div
        className="group-report__matrix-scroll"
        role="region"
        aria-label={MATRIXARIA__TEXTLABEL[LANGUAGE]}
        tabIndex={0}
      >
        <table className="group-report__matrix">
          <thead>
            <tr>
              <th scope="col" className="group-report__matrix-sticky">{PARTICIPANTHEADER__TEXTLABEL[LANGUAGE]}</th>
              {activities.map((activity) => (
                <th key={activity.id} scope="col" className="group-report__matrix-head">
                  <InfoTooltip text={`${activity.stageName} · ${REWARDLABEL__TEXTLABEL[LANGUAGE]}: ${activity.reward}`}>
                    <span>{activity.name}</span>
                  </InfoTooltip>
                  {activity.isVisible ? null : (
                    <span className="group-report__hidden-tag" title={HIDDENACTIVITYHINT__TEXTLABEL[LANGUAGE]}>
                      {HIDDENACTIVITY__TEXTLABEL[LANGUAGE]}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageStudents.map((student) => (
              <tr key={student.accountId}>
                <th scope="row" className="group-report__matrix-sticky">
                  {[student.name, student.surname].filter(Boolean).join(' ')}
                </th>
                {activities.map((activity) => {
                  const isCompleted = completionMaps.get(student.accountId)?.get(activity.id)?.status === COMPLETED_STATUS;
                  return (
                    <td
                      key={activity.id}
                      className={`group-report__matrix-cell${isCompleted ? ' group-report__matrix-cell--done' : ''}`}
                      aria-label={isCompleted ? COMPLETEDCELL__TEXTLABEL[LANGUAGE] : NOTCOMPLETEDCELL__TEXTLABEL[LANGUAGE]}
                    >
                      {isCompleted ? '✓' : '–'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="group-report__matrix-sticky">{COMPLETIONFOOTER__TEXTLABEL[LANGUAGE]}</th>
              {activities.map((activity) => (
                <td key={activity.id} className="group-report__matrix-cell group-report__matrix-footer-cell">
                  {completionByActivity.get(activity.id) ?? 0}%
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      {totalPages > 1 && !isPrinting ? (
        <div className="group-report__pagination group-report__no-print">
          <Pagination
            totalPages={totalPages}
            page={currentPage}
            onPageChange={setPage}
            ariaLabel={PAGINATIONARIA__TEXTLABEL[LANGUAGE]}
          />
        </div>
      ) : null}
    </>
  );
}
