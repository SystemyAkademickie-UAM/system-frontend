/**
 * @file GroupReportPrintActivities.jsx
 * @description Sekcja „Aktywności” wydruku raportu grupy: jeden wiersz na aktywność (zamiast szerokiej macierzy) z liczbą i procentem zaliczeń.
 */

import { useMemo, useState } from 'react';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { activityCompletionCounts, completionPercent, visibleActivities } from './groupReportModel.js';

const TITLE__TEXTLABEL = { polish: 'Aktywności', english: 'Activities' };
const COLUMNACTIVITY__TEXTLABEL = { polish: 'Aktywność', english: 'Activity' };
const COLUMNSTAGE__TEXTLABEL = { polish: 'Etap', english: 'Stage' };
const COLUMNREWARD__TEXTLABEL = { polish: 'Nagroda', english: 'Reward' };
const COLUMNCOMPLETED__TEXTLABEL = { polish: 'Zaliczone', english: 'Completed' };
const HIDDENACTIVITY__TEXTLABEL = { polish: 'ukryta', english: 'hidden' };
const NOACTIVITIES__TEXTLABEL = { polish: 'Brak aktywności w tej grupie (lub w wybranym etapie).', english: 'No activities in this group (or in the selected stage).' };

/** Column widths in percent. */
const COLUMN_WIDTHS_PERCENT = { activity: 40, stage: 25, reward: 12, completed: 23 };

/**
 * @param {{ report: object, students: Array<object>, stageId: string }} props `students` are the filtered participants
 */
export default function GroupReportPrintActivities({ report, students, stageId }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const activities = useMemo(() => visibleActivities(report, stageId), [report, stageId]);
  const completedCounts = useMemo(() => activityCompletionCounts(students, activities), [students, activities]);

  return (
    <section className="group-report-print__section" aria-labelledby="group-report-print-activities">
      <h2 id="group-report-print-activities">{TITLE__TEXTLABEL[LANGUAGE]}</h2>
      {activities.length === 0 ? (
        <p>{NOACTIVITIES__TEXTLABEL[LANGUAGE]}</p>
      ) : (
        <table className="group-report-print__table">
          <colgroup>
            <col style={{ width: `${COLUMN_WIDTHS_PERCENT.activity}%` }} />
            <col style={{ width: `${COLUMN_WIDTHS_PERCENT.stage}%` }} />
            <col style={{ width: `${COLUMN_WIDTHS_PERCENT.reward}%` }} />
            <col style={{ width: `${COLUMN_WIDTHS_PERCENT.completed}%` }} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">{COLUMNACTIVITY__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNSTAGE__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNREWARD__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNCOMPLETED__TEXTLABEL[LANGUAGE]}</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((activity) => {
              const completed = completedCounts.get(activity.id) ?? 0;
              return (
                <tr key={activity.id}>
                  <th scope="row">
                    {activity.name}
                    {activity.isVisible ? null : (
                      <span className="group-report-print__muted"> ({HIDDENACTIVITY__TEXTLABEL[LANGUAGE]})</span>
                    )}
                  </th>
                  <td>{activity.stageName}</td>
                  <td>{activity.reward}</td>
                  <td>{completed}/{students.length} ({completionPercent(completed, students.length)}%)</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
