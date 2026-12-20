/**
 * @file ProfileHistoryContent.jsx
 * @description Zakładka historii zdarzeń użytkownika (/profile/history oraz /student-profile/:studentId/history).
 */

import { useState } from 'react';
import ProfilePageLayout from '../group-profile/ProfilePageLayout.jsx';
import { useProfileStudentProfileContext } from '../group-profile/ProfileStudentProfileContext.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import StudentHistoryPanel from './StudentHistoryPanel.jsx';
import './StudentHistoryPanel.css';

const PAGE_COPY = {
  polish: {
    title: 'Historia użytkownika',
    subtitle: 'Chronologiczna lista zdobytych rang, odznak, ukończonych aktywności, zakupów, użytych przedmiotów i wyników w rankingach.',
  },
  english: {
    title: 'User history',
    subtitle: 'Chronological list of earned ranks, badges, completed activities, purchases, used items, and ranking results.',
  },
};

function ProfileHistoryInner() {
  const { groupId, profile, studentId } = useProfileStudentProfileContext();
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const copy = PAGE_COPY[LANGUAGE] ?? PAGE_COPY.polish;

  if (studentId && !profile?.studentAccountId) {
    return null;
  }

  return (
    <div className="student-history-content">
      <div className="student-history-content__header">
        <h2 className="student-history-content__title">{copy.title}</h2>
        <p className="student-history-content__subtitle">{copy.subtitle}</p>
      </div>
      <StudentHistoryPanel
        groupId={groupId}
        studentAccountId={studentId ? profile?.studentAccountId : null}
      />
    </div>
  );
}

export default function ProfileHistoryContent() {
  return (
    <ProfilePageLayout>
      <ProfileHistoryInner />
    </ProfilePageLayout>
  );
}
