/**
 * @file ActivitiesContent.jsx
 * @description Główny komponent widoku strony dla obszaru ActivitiesContent.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useCallback, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button, CharacterLimitedField, LoadingSpinner, SearchBar, useToast } from '../../../components/ui/index.js';
import { STAGE_NAME_MAX_LENGTH } from '../../../constants/fieldLimits.js';
import { SVG_ICONS } from '../../../constants/svgIcons.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { useGroupActivities } from './useGroupActivities.js';
import ActivitiesTreeTable from './shared/ActivitiesTreeTable.jsx';
import ActivityFormModal from './modals/ActivityFormModal.jsx';
import ActivityDeleteModal from './modals/ActivityDeleteModal.jsx';
import ActivityAssignModal from './modals/ActivityAssignModal.jsx';
import StageFormModal from './modals/StageFormModal.jsx';
import StageDeleteModal from './modals/StageDeleteModal.jsx';
import { buildStageCloneName } from '../../../utils/stages/stageCloneName.js';
import StageCloneModal from './modals/StageCloneModal.jsx';
import StageTemplateModal from './modals/StageTemplateModal.jsx';
import './shared/activitiesShared.css';

// === GŁÓWNY KOMPONENT WIDOKU ===
function filterStages(stages, query) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return stages;

  return stages.reduce((result, stage) => {
    const stageMatches = stage.name.toLowerCase().includes(normalized);
    const matchingActivities = stage.activities.filter((activity) => (
      activity.name.toLowerCase().includes(normalized)
    ));

    if (stageMatches) {
      result.push(stage);
      return result;
    }

    if (matchingActivities.length > 0) {
      result.push({
        ...stage,
        expanded: true,
        activities: matchingActivities,

      });
    }

    return result;
  }, []);
}

export default function ActivitiesContent() {
  const {
    stages,
    isLoading,
    error,
    refetch,
    toggleStageExpanded,
    createStage,
    updateStage,
    deleteStage,
    copyStage,
    reorderStages,
    createActivity,
    updateActivity,
    deleteActivity,
    toggleActivityVisibility,
  } = useGroupActivities();
  const { groupId } = useParams();
  const { showSuccess } = useToast();

  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const [searchQuery, setSearchQuery] = useState('');
  const [newStageName, setNewStageName] = useState('');
  const [activeModal, setActiveModal] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  const ADDACTIVITY__TEXTLABEL = {
    polish: 'Dodaj aktywność',
    english: 'Add Activity',
  };
  const TEMPLATE__TEXTLABEL = {
    polish: 'Szablon',
    english: 'Template',
  };
  const EDITSTAGE__TEXTLABEL = {
    polish: 'Edytuj etap',
    english: 'Edit Stage',
  };
  const EDITSTAGEDESCRIPTION__TEXTLABEL = {
    polish: 'Zmień nazwę etapu.',
    english: 'Change the stage name.',
  };
  const VISIBILITY_HIDE_STAGE__TEXTLABEL = {
    polish: 'Ukryj etap',
    english: 'Hide stage',
  };
  const VISIBILITY_SHOW_STAGE__TEXTLABEL = {
    polish: 'Pokaż etap',
    english: 'Show stage',
  };
  const VISIBILITY_HIDE_ACT__TEXTLABEL = {
    polish: 'Ukryj aktywność',
    english: 'Hide activity',
  };
  const VISIBILITY_SHOW_ACT__TEXTLABEL = {
    polish: 'Pokaż aktywność',
    english: 'Show activity',
  };
  const VISIBILITY_ACT_DESC__TEXTLABEL = {
    polish: 'Zmień widoczność aktywności dla studentów.',
    english: 'Change activity visibility for students.',
  };
  const COPYSTAGE__TEXTLABEL = {
    polish: 'Kopiuj etap',
    english: 'Copy Stage',
  };
  const COPYSTAGEDESCRIPTION__TEXTLABEL = {
    polish: 'Utwórz kopię etapu wraz z aktywnościami.',
    english: 'Create a copy of the stage with activities.',
  };
  const DELETESTAGE__TEXTLABEL = {
    polish: 'Usuń etap',
    english: 'Delete Stage',
  };
  const ASSIGNACTIVITY__TEXTLABEL = {
    polish: 'Przypisz aktywność',
    english: 'Assign Activity',
  };
  const EDITACTIVITY__TEXTLABEL = {
    polish: 'Edytuj aktywność',
    english: 'Edit Activity',
  };
  const EDITACTIVITYDESCRIPTION__TEXTLABEL = {
    polish: 'Zmień nazwę, opisy lub nagrodę.',
    english: 'Change name, descriptions or reward.',
  };
  const DELETEACTIVITY__TEXTLABEL = {
    polish: 'Usuń aktywność',
    english: 'Delete Activity',
  };
  const NEWSTAGEPLACEHOLDER__TEXTLABEL = {
    polish: 'Nazwa nowego etapu',
    english: 'New stage name',
  };
  const ADDSTAGBUTTON__TEXTLABEL = {
    polish: 'Dodaj etap',
    english: 'Add Stage',
  };
  const STAGESCOUNT__TEXTLABEL = {
    polish: 'Etapy',
    english: 'Stages',
  };
  const SEARCHPLACEHOLDER__TEXTLABEL = {
    polish: 'Szukaj etapów i aktywności...',
    english: 'Search stages and activities...',
  };
  const SEARCH__TEXTLABEL = {
    polish: 'Szukaj etapów i aktywności',
    english: 'Search stages and activities',
  };
  const LOADING__TEXTLABEL = {
    polish: 'Ładowanie etapów...',
    english: 'Loading stages...',
  };
  const NOSTAGES__TEXTLABEL = {
    polish: 'Brak etapów w tej grupie. Dodaj pierwszy etap powyżej.',
    english: 'No stages in this group. Add the first stage above.',
  };

const NOSEARCHRESULTS__TEXTLABEL = {
    polish: 'Brak wyników wyszukiwania.',
    english: 'No search results.',
  };

  const openModal = useCallback((type, payload = {}) => {
    setActiveModal({ type, ...payload });
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
  }, []);

  const filteredStages = useMemo(
    () => filterStages(stages, searchQuery),
    [stages, searchQuery],
  );

  const handleToggleExpand = useCallback((stageId) => {
    toggleStageExpanded(stageId);
  }, [toggleStageExpanded]);

  const handleAddStage = useCallback(async () => {
    const result = await createStage(newStageName);
    if (result.ok) {
      setNewStageName('');
    }
  }, [createStage, newStageName]);

  const handleStageEditConfirm = useCallback(async (values) => {
    if (!activeModal?.stage) return;
    setModalLoading(true);
    const result = await updateStage(activeModal.stage.id, values);
    setModalLoading(false);
    if (result.ok) closeModal();
  }, [activeModal, updateStage, closeModal]);

  const handleStageCloneConfirm = useCallback(async (cloneName) => {
    if (!activeModal?.stage) return;
    setModalLoading(true);
    const result = await copyStage(activeModal.stage.id, cloneName);
    setModalLoading(false);
    if (result.ok) closeModal();
  }, [activeModal, copyStage, closeModal]);

  const handleStageDeleteConfirm = useCallback(async () => {
    if (!activeModal?.stage) return;
    setModalLoading(true);
    const result = await deleteStage(activeModal.stage.id);
    setModalLoading(false);
    if (result.ok) closeModal();
  }, [activeModal, deleteStage, closeModal]);

  const handleActivityCreateConfirm = useCallback(async (values) => {
    if (!activeModal?.stage) return;
    setModalLoading(true);
    const result = await createActivity(activeModal.stage.id, values);
    setModalLoading(false);
    if (result.ok) closeModal();
  }, [activeModal, createActivity, closeModal]);

  const handleActivityEditConfirm = useCallback(async (values) => {

    if (!activeModal?.stage || !activeModal?.activity) return;
    setModalLoading(true);
    const result = await updateActivity(
      activeModal.stage.id,
      activeModal.activity.id,
      values,
    );
    setModalLoading(false);
    if (result.ok) closeModal();
  }, [activeModal, updateActivity, closeModal]);

  const handleActivityDeleteConfirm = useCallback(async () => {
    if (!activeModal?.stage || !activeModal?.activity) return;
    setModalLoading(true);
    const result = await deleteActivity(activeModal.stage.id, activeModal.activity.id);
    setModalLoading(false);
    if (result.ok) closeModal();
  }, [activeModal, deleteActivity, closeModal]);

  const stageRowActions = useMemo(() => ({
    inlineActions: [
      {
        id: 'template',
        label: TEMPLATE__TEXTLABEL[LANGUAGE],
        iconFile: SVG_ICONS.nav.documents,
        ariaLabel: TEMPLATE__TEXTLABEL[LANGUAGE],
        onSelect: (stage) => openModal('stageTemplate', { stage }),
      },
      {
        id: 'addActivity',
        label: ADDACTIVITY__TEXTLABEL[LANGUAGE],
        iconFile: SVG_ICONS.actions.add,
        ariaLabel: ADDACTIVITY__TEXTLABEL[LANGUAGE],
        onSelect: (stage) => openModal('createActivity', { stage }),
      },
      {
        id: 'visibility',
        label: (stageItem) => (
          stageItem?.visibilityStatus === 0
            ? VISIBILITY_SHOW_STAGE__TEXTLABEL[LANGUAGE]
            : VISIBILITY_HIDE_STAGE__TEXTLABEL[LANGUAGE]
        ),
        iconFile: (stageItem) => (
          stageItem?.visibilityStatus === 0
            ? SVG_ICONS.actions.hide
            : SVG_ICONS.actions.show
        ),
        ariaLabel: (stageItem) => (
          stageItem?.visibilityStatus === 0
            ? VISIBILITY_SHOW_STAGE__TEXTLABEL[LANGUAGE]
            : VISIBILITY_HIDE_STAGE__TEXTLABEL[LANGUAGE]
        ),
        onSelect: async (stageItem) => {
          const nextStatus = stageItem.visibilityStatus === 1 ? 0 : 1;
          await updateStage(stageItem.id, { visibilityStatus: nextStatus });
        },
      },
    ],
    menuItems: [
      {
        id: 'edit',
        label: EDITSTAGE__TEXTLABEL[LANGUAGE],
        description: EDITSTAGEDESCRIPTION__TEXTLABEL[LANGUAGE],
        onSelect: (stage) => openModal('editStage', { stage }),
      },
      {
        id: 'copy',
        label: COPYSTAGE__TEXTLABEL[LANGUAGE],
        description: COPYSTAGEDESCRIPTION__TEXTLABEL[LANGUAGE],
        onSelect: (stageItem) => {
          const defaultName = buildStageCloneName(
            stageItem.name,
            stages.map((item) => item.name),
          );
          openModal('cloneStage', { stage: stageItem, defaultCloneName: defaultName });
        },
      },
    ],
    onDelete: (stage) => openModal('deleteStage', { stage }),
    deleteLabel: DELETESTAGE__TEXTLABEL[LANGUAGE],
    deleteAriaLabel: (stage) => `${DELETESTAGE__TEXTLABEL[LANGUAGE]} ${stage.name}`,
  }), [openModal, copyStage, updateStage, stages, LANGUAGE]);

  const activityRowActions = useMemo(() => ({
    inlineActions: [
      {
        id: 'visibility',
        label: ({ activity }) => (
          (activity?.visibilityStatus === 0 || activity?.isPublished === false || activity?.isVisible === false)
            ? VISIBILITY_SHOW_ACT__TEXTLABEL[LANGUAGE]
            : VISIBILITY_HIDE_ACT__TEXTLABEL[LANGUAGE]
        ),
        iconFile: ({ activity }) => (
          (activity?.visibilityStatus === 0 || activity?.isPublished === false || activity?.isVisible === false)
            ? SVG_ICONS.actions.hide
            : SVG_ICONS.actions.show
        ),
        ariaLabel: ({ activity }) => (
          (activity?.visibilityStatus === 0 || activity?.isPublished === false || activity?.isVisible === false)
            ? VISIBILITY_SHOW_ACT__TEXTLABEL[LANGUAGE]
            : VISIBILITY_HIDE_ACT__TEXTLABEL[LANGUAGE]
        ),
        onSelect: ({ stage, activity }) => toggleActivityVisibility(stage.id, activity.id),
      },
      {
        id: 'assign',
        label: ASSIGNACTIVITY__TEXTLABEL[LANGUAGE],
        iconFile: SVG_ICONS.actions.assign,
        ariaLabel: ASSIGNACTIVITY__TEXTLABEL[LANGUAGE],
        onSelect: ({ stage, activity }) => openModal('assignActivity', { stage, activity }),
      },
    ],
    menuItems: [
      {
        id: 'edit',
        label: EDITACTIVITY__TEXTLABEL[LANGUAGE],
        description: EDITACTIVITYDESCRIPTION__TEXTLABEL[LANGUAGE],
        onSelect: ({ stage, activity }) => openModal('editActivity', { stage, activity }),
      },
      {
        id: 'visibility',
        label: ({ activity }) => (
          (activity?.visibilityStatus === 0 || activity?.isPublished === false || activity?.isVisible === false)
            ? VISIBILITY_SHOW_ACT__TEXTLABEL[LANGUAGE]
            : VISIBILITY_HIDE_ACT__TEXTLABEL[LANGUAGE]
        ),
        description: VISIBILITY_ACT_DESC__TEXTLABEL[LANGUAGE],
        onSelect: ({ stage, activity }) => toggleActivityVisibility(stage.id, activity.id),
      },
    ],
    onDelete: ({ stage, activity }) => openModal('deleteActivity', { stage, activity }),
    deleteLabel: DELETEACTIVITY__TEXTLABEL[LANGUAGE],
    deleteAriaLabel: ({ activity }) => `${DELETEACTIVITY__TEXTLABEL[LANGUAGE]} ${activity.name}`,
  }), [openModal, toggleActivityVisibility, LANGUAGE]);

  const modalStage = activeModal?.stage ?? null;

const modalActivity = activeModal?.activity ?? null;

// === RENDEROWANIE WIDOKU ===
  return (
    <div className="activities-page">
      {error ? (
        <p className="activities-page__error" role="alert">{error}</p>
      ) : null}

      <div className="maq-section-page__toolbar">
        <div className="maq-section-page__toolbar-start">
          <div className="activities-page__add-island">
            <div className="activities-page__add-field">
              <CharacterLimitedField
                value={newStageName}
                maxLength={STAGE_NAME_MAX_LENGTH}
                placement="inside"
              >
                <input
                  id="new-stage-name"
                  type="text"
                  className="activities-page__add-input"
                  value={newStageName}
                  onChange={(event) => setNewStageName(event.target.value)}
                  placeholder={NEWSTAGEPLACEHOLDER__TEXTLABEL[LANGUAGE]}
                  aria-label={NEWSTAGEPLACEHOLDER__TEXTLABEL[LANGUAGE]}
                  maxLength={STAGE_NAME_MAX_LENGTH}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      handleAddStage();
                    }
                  }}
                />
              </CharacterLimitedField>
            </div>
            <Button variant="primary" size="md" onClick={handleAddStage}>
              {ADDSTAGBUTTON__TEXTLABEL[LANGUAGE]}
            </Button>
          </div>
        </div>

        <div className="maq-section-page__toolbar-end">
          <span className="activities-page__count">
            {STAGESCOUNT__TEXTLABEL[LANGUAGE]}
            {' '}
            {stages.length}
          </span>

          <SearchBar
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={SEARCHPLACEHOLDER__TEXTLABEL[LANGUAGE]}
            name="activities-search"
            className="activities-page__search"
            aria-label={SEARCH__TEXTLABEL[LANGUAGE]}
          />
        </div>
      </div>

      {isLoading ? (
        <LoadingSpinner size="lg" />
      ) : filteredStages.length === 0 ? (
        <p className="activities-page__empty">
          {stages.length === 0
            ? NOSTAGES__TEXTLABEL[LANGUAGE]
            : NOSEARCHRESULTS__TEXTLABEL[LANGUAGE]}
        </p>
      ) : (
        <ActivitiesTreeTable
          stages={filteredStages}
          onToggleExpand={handleToggleExpand}
          stageRowActions={stageRowActions}
          activityRowActions={activityRowActions}
          onReorderStages={reorderStages}
          onActivityDoubleClick={(stage, activity) => openModal('editActivity', { stage, activity })}
        />
      )}

      <StageFormModal
        isOpen={activeModal?.type === 'editStage'}
        stage={modalStage}
        onClose={closeModal}
        onConfirm={handleStageEditConfirm}
        isLoading={modalLoading}
      />

      <StageDeleteModal
        isOpen={activeModal?.type === 'deleteStage'}
        stage={modalStage}
        onClose={closeModal}
        onConfirm={handleStageDeleteConfirm}
        isLoading={modalLoading}
      />

      <StageCloneModal
        isOpen={activeModal?.type === 'cloneStage'}
        stage={modalStage}
        defaultName={activeModal?.defaultCloneName ?? ''}
        onClose={closeModal}
        onConfirm={handleStageCloneConfirm}
        isLoading={modalLoading}
      />

      <StageTemplateModal
        isOpen={activeModal?.type === 'stageTemplate'}
        groupId={groupId}
        stage={modalStage}
        onClose={closeModal}
        onApplied={async (summary) => {
          const createdCount = summary?.createdActivities?.length ?? 0;
          const grantedCount = summary?.grantedCompletions ?? 0;
          showSuccess(
            createdCount > 0
              ? `Utworzono aktywności: ${createdCount}, zaliczono: ${grantedCount}.`
              : `Zaliczono aktywności: ${grantedCount}.`,
          );
          await refetch?.();
        }}
      />

      <ActivityFormModal
        isOpen={activeModal?.type === 'createActivity'}
        stageName={modalStage?.name}
        onClose={closeModal}
        onConfirm={handleActivityCreateConfirm}
        isLoading={modalLoading}
      />

      <ActivityFormModal
        isOpen={activeModal?.type === 'editActivity'}
        activity={modalActivity}
        stageName={modalStage?.name}
        onClose={closeModal}
        onConfirm={handleActivityEditConfirm}
        isLoading={modalLoading}
      />

      <ActivityDeleteModal
        isOpen={activeModal?.type === 'deleteActivity'}
        activity={modalActivity}
        onClose={closeModal}
        onConfirm={handleActivityDeleteConfirm}
        isLoading={modalLoading}
      />

      <ActivityAssignModal
        isOpen={activeModal?.type === 'assignActivity'}
        activity={modalActivity}
        groupId={groupId}
        onClose={closeModal}
      />
    </div>
  );
}
