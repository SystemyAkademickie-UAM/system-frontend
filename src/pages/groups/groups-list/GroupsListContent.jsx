/**
 * @file GroupsListContent.jsx
 * @description Główny komponent widoku strony dla obszaru GroupsListContent.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SearchBar, Button } from '../../../components/ui/index.js';
import { RoleVisibility } from '../../../components/guards/index.js';
import { APP_ROLE } from '../../../navigation/shellTemplates.config.js';
import { templatesPath, groupMainPath, groupAdminPerspectivePath } from '../../../routes/pathRegistry.js';
import GroupCard from './GroupCard.jsx';
import GroupsListCreator from './GroupsListCreator.jsx';
import GroupsListHero from './GroupsListHero.jsx';
import GroupEditModal from './modals/GroupEditModal.jsx';
import GroupDeleteConfirmModal from './modals/GroupDeleteConfirmModal.jsx';
import { useAppRole } from '../../../context/AppRoleContext.jsx';
import { useGroupsList } from './useGroupsList.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import './GroupsListContent.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const SECTIONTITLE__TEXTLABEL = {
  polish: 'Twoje grupy',
  english: 'Your Groups',
};
const ADMINSECTIONTITLE__TEXTLABEL = {
  polish: 'Grupy',
  english: 'Groups',
};
const SEARCHPLACEHOLDER__TEXTLABEL = {
  polish: 'Szukaj kampanii...',
  english: 'Search campaigns...',
};
const SEARCH__TEXTLABEL = {
  polish: 'Szukaj kampanii po nazwie, przedmiocie lub osobie prowadzącej',
  english: 'Search campaigns by name, subject or lecturer',
};
const TEMPLATESGALLERYBUTTON__TEXTLABEL = {
  polish: 'Galeria szablonów',
  english: 'Templates Gallery',
};
const CREATEGROUPBUTTON__TEXTLABEL = {
  polish: 'Stwórz grupę',
  english: 'Create Group',
};
const LOADINGMESSAGE__TEXTLABEL = {
  polish: 'Ładowanie grup...',
  english: 'Loading groups...',
};
const NOSEARCHRESULTS__TEXTLABEL = {
  polish: 'Nie znaleziono grup pasujących do wyszukiwania.',
  english: 'No groups matching the search.',
};
const NOSYSTEMGROUPS__TEXTLABEL = {
  polish: 'Brak grup w systemie.',
  english: 'No groups in the system.',
};
const NOMYGROUPSSEARCH__TEXTLABEL = {
  polish: 'Brak przypisanych grup pasujących do wyszukiwania.',
  english: 'No assigned groups matching the search.',
};
const NOTINANYGROUP__TEXTLABEL = {
  polish: 'Nie należysz jeszcze do żadnej grupy.',
  english: 'You are not in any group yet.',
};
const ALLGROUPSHIDDEN__TEXTLABEL = {
  polish: 'Wszystkie Twoje grupy są ukryte.',
  english: 'All your groups are hidden.',
};
const OTHERGROUPS__TEXTLABEL = {
  polish: 'Pozostałe grupy',
  english: 'Other Groups',
};
const NOOTHERGROUPSSEARCH__TEXTLABEL = {
  polish: 'Brak pozostałych grup pasujących do wyszukiwania.',
  english: 'No other groups matching the search.',
};
const NOOTHERGROUPS__TEXTLABEL = {
  polish: 'Brak innych grup w systemie.',
  english: 'No other groups in the system.',
};
const HIDDENGROUPS__TEXTLABEL = {
  polish: 'Ukryte grupy',
  english: 'Hidden groups',
};

// === GŁÓWNY KOMPONENT WIDOKU ===
function GroupsGrid({
  groups,
  emptyMessage,
  onEditGroup,
  onDeleteGroup,
  onToggleHideGroup = null,
  pendingHiddenIds = null,
}) {
  if (groups.length === 0) {
    return <p className="groups-list__message groups-list__message--section">{emptyMessage}</p>;
  }

  return (
    <ul className="groups-list__grid">
      {groups.map((group) => (
        <li key={group.id} className="groups-list__grid-item">
          <GroupCard
            group={group}
            onEditGroup={onEditGroup}
            onDeleteGroup={onDeleteGroup}
            onToggleHideGroup={onToggleHideGroup}
            isHidePending={Boolean(pendingHiddenIds?.has(String(group.id)))}
          />
        </li>
      ))}
    </ul>
  );
}

export default function GroupsListContent() {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const navigate = useNavigate();
  const {
    myGroups,
    hiddenGroups,
    otherGroups,
    totalHiddenCount,
    searchQuery,
    setSearchQuery,
    isLoading,
    errorMessage,
    pendingHiddenIds,
    toggleGroupHidden,
    refetch,
  } = useGroupsList();
  const { role } = useAppRole();
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [deletingGroup, setDeletingGroup] = useState(null);
  const [isHiddenGroupsExpanded, setIsHiddenGroupsExpanded] = useState(false);

  const showOtherGroups = role !== APP_ROLE.LECTURER && role !== APP_ROLE.ADMIN && role !== APP_ROLE.SUPERADMIN;
  const canHideGroups = role === APP_ROLE.LECTURER || role === APP_ROLE.STUDENT;
  const showHiddenGroupsSection = canHideGroups && hiddenGroups.length > 0;
  const hasAnyGroups =
    myGroups.length > 0 ||
    showHiddenGroupsSection ||
    (showOtherGroups && otherGroups.length > 0);

  const isFiltering = searchQuery.trim().length > 0;

  const emptyMyGroupsMessage = isFiltering
    ? NOMYGROUPSSEARCH__TEXTLABEL[LANGUAGE]
    : (canHideGroups && totalHiddenCount > 0
      ? ALLGROUPSHIDDEN__TEXTLABEL[LANGUAGE]
      : NOTINANYGROUP__TEXTLABEL[LANGUAGE]);

  const handleCreatorClose = () => {
    setIsCreatorOpen(false);
  };

  const handleGroupCreated = ({ groupId, groupName, subjectName }) => {
    setIsCreatorOpen(false);

    if (!groupId) {
      void refetch();
      return;
    }

    const trimmedSubject = subjectName?.trim();
    const successMessage = trimmedSubject
      ? `Grupa „${groupName}” (${trimmedSubject}) została utworzona.`
      : `Grupa „${groupName}” została utworzona.`;

    const isAdminOrSuper = role === APP_ROLE.ADMIN || role === APP_ROLE.SUPERADMIN;
    const targetUrl = isAdminOrSuper
      ? groupAdminPerspectivePath(String(groupId))
      : groupMainPath(String(groupId));

    navigate(targetUrl, {
      state: { joinSuccessMessage: successMessage },
    });
  };

  // === RENDEROWANIE WIDOKU ===
  return (
    <section className="groups-list" aria-labelledby="groups-list-section-title">
      <GroupsListHero />

      <div className="groups-list__controls">
        <h2 id="groups-list-section-title" className="groups-list__section-title">
          {role === APP_ROLE.ADMIN || role === APP_ROLE.SUPERADMIN
            ? ADMINSECTIONTITLE__TEXTLABEL[LANGUAGE]
            : SECTIONTITLE__TEXTLABEL[LANGUAGE]}
        </h2>
        <div className="groups-list__actions">
          <SearchBar
            className="groups-list__search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={SEARCHPLACEHOLDER__TEXTLABEL[LANGUAGE]}
            aria-label={SEARCH__TEXTLABEL[LANGUAGE]}
          />
          <RoleVisibility allowedRoles={[APP_ROLE.LECTURER]}>
            <Button
              type="button"
              variant="secondary"
              className="groups-list__templates-btn"
              to={templatesPath()}
            >
              {TEMPLATESGALLERYBUTTON__TEXTLABEL[LANGUAGE]}
            </Button>
          </RoleVisibility>
          <RoleVisibility allowedRoles={[APP_ROLE.LECTURER, APP_ROLE.ADMIN, APP_ROLE.SUPERADMIN]}>
            <Button
              type="button"
              variant="primary"
              className="groups-list__create-btn"
              onClick={() => setIsCreatorOpen(true)}
            >
              {CREATEGROUPBUTTON__TEXTLABEL[LANGUAGE]}
            </Button>
          </RoleVisibility>
        </div>
      </div>

      <GroupsListCreator
        isOpen={isCreatorOpen}
        onClose={handleCreatorClose}
        onCreated={handleGroupCreated}
      />

      <GroupEditModal
        isOpen={Boolean(editingGroup)}
        group={editingGroup}
        onClose={() => setEditingGroup(null)}
        onSaved={() => void refetch()}
      />

      <GroupDeleteConfirmModal
        isOpen={Boolean(deletingGroup)}
        group={deletingGroup}
        onClose={() => setDeletingGroup(null)}
        onDeleted={() => void refetch()}
      />

      {errorMessage ? (
        <p className="groups-list__message groups-list__message--error" role="alert">
          {errorMessage}
        </p>
      ) : null}

      {isLoading ? (
        <p className="groups-list__message" aria-live="polite">
          {LOADINGMESSAGE__TEXTLABEL[LANGUAGE]}
        </p>
      ) : !hasAnyGroups ? (
        <p className="groups-list__message" aria-live="polite">
          {isFiltering
            ? NOSEARCHRESULTS__TEXTLABEL[LANGUAGE]
            : NOSYSTEMGROUPS__TEXTLABEL[LANGUAGE]}
        </p>
      ) : (
        <>
          <div className="groups-list__section">
            <GroupsGrid
              groups={myGroups}
              emptyMessage={emptyMyGroupsMessage}
              onEditGroup={(g) => setEditingGroup(g)}
              onDeleteGroup={(g) => setDeletingGroup(g)}
              onToggleHideGroup={canHideGroups ? toggleGroupHidden : null}
              pendingHiddenIds={pendingHiddenIds}
            />
          </div>

          {showOtherGroups ? (
            <>
              <hr className="groups-list__divider" aria-hidden="true" />

              <div className="groups-list__section">
                <h3 className="groups-list__subsection-title">{OTHERGROUPS__TEXTLABEL[LANGUAGE]}</h3>
                <GroupsGrid
                  groups={otherGroups}
                  emptyMessage={
                    isFiltering
                      ? NOOTHERGROUPSSEARCH__TEXTLABEL[LANGUAGE]
                      : NOOTHERGROUPS__TEXTLABEL[LANGUAGE]
                  }
                  onEditGroup={(g) => setEditingGroup(g)}
                  onDeleteGroup={(g) => setDeletingGroup(g)}
                />
              </div>
            </>
          ) : null}

          {showHiddenGroupsSection ? (
            <>
              <hr className="groups-list__divider" aria-hidden="true" />

              <div className="groups-list__section groups-list__hidden-section">
                <button
                  type="button"
                  className="groups-list__hidden-toggle"
                  aria-expanded={isHiddenGroupsExpanded}
                  aria-controls="groups-list-hidden-panel"
                  onClick={() => setIsHiddenGroupsExpanded((prev) => !prev)}
                >
                  <svg
                    className={`groups-list__hidden-chevron${isHiddenGroupsExpanded ? ' groups-list__hidden-chevron--open' : ''}`}
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="7 5 13 10 7 15" />
                  </svg>
                  <span>{`${HIDDENGROUPS__TEXTLABEL[LANGUAGE]} (${hiddenGroups.length})`}</span>
                </button>

                {isHiddenGroupsExpanded ? (
                  <div id="groups-list-hidden-panel" className="groups-list__hidden-panel">
                    <GroupsGrid
                      groups={hiddenGroups}
                      emptyMessage=""
                      onEditGroup={(g) => setEditingGroup(g)}
                      onDeleteGroup={(g) => setDeletingGroup(g)}
                      onToggleHideGroup={toggleGroupHidden}
                      pendingHiddenIds={pendingHiddenIds}
                    />
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
        </>
      )}
    </section>
  );
}
