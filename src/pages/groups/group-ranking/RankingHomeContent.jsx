/**
 * @file RankingHomeContent.jsx
 * @description Główny widok systemu rankingowego (/groups/:groupId/ranking).
 * Wyświetla aktywne wyścigi, zaplanowane wyścigi oraz ostatni zakończony wyścig.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SectionPageLayout from '../../../components/layout/sectionPage/SectionPageLayout.jsx';
import { Button, LoadingSpinner, useToast } from '../../../components/ui/index.js';
import useGroupSubNav from '../../../navigation/useGroupSubNav.js';
import { groupRankingHistoryPath } from '../../../routes/pathRegistry.js';
import {
  createRankingRace,
  deleteRankingRace,
  fetchGroupRankingsOverview,
  fetchRankingRewardOptions,
  finishRankingRace,
  startRankingRace,
  updateRankingRace,
} from '../../../services/ranking.api.js';
import { subscribeGroupContentChanges } from '../../../utils/groupContentInvalidation.js';
import RankingRaceCard from './components/RankingRaceCard.jsx';
import CreateRaceModal from './modals/CreateRaceModal.jsx';
import FinishRaceModal from './modals/FinishRaceModal.jsx';
import './Ranking.css';

const AUTO_REFRESH_MS = 30_000;

export default function RankingHomeContent() {
  const { groupId } = useParams();
  const nav = useGroupSubNav('group-ranking');
  const { showSuccess, showError } = useToast();

  const [overview, setOverview] = useState(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyRaceId, setBusyRaceId] = useState(null);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingRace, setEditingRace] = useState(null);
  const [rewardOptions, setRewardOptions] = useState({ ranks: [], items: [] });
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [submittingForm, setSubmittingForm] = useState(false);

  const [finishTargetRace, setFinishTargetRace] = useState(null);
  const [finishingRace, setFinishingRace] = useState(false);

  const overviewRef = useRef(null);
  overviewRef.current = overview;

  const loadOverview = useCallback(async ({ silent = false } = {}) => {
    if (!groupId) {
      return;
    }
    if (!silent && !overviewRef.current) {
      setIsLoading(true);
    }
    setErrorMessage('');

    const result = await fetchGroupRankingsOverview(groupId);
    if (result.ok && result.data) {
      setOverview(result.data);
      const serverMs = new Date(result.data.serverNow).getTime();
      if (Number.isFinite(serverMs)) {
        setServerOffsetMs(serverMs - Date.now());
      }
      setRefreshKey((prev) => prev + 1);
    } else if (!silent || !overviewRef.current) {
      setErrorMessage(result.error || 'Nie udało się pobrać rankingów grupy.');
    }
    setIsLoading(false);
  }, [groupId]);

  useEffect(() => {
    setOverview(null);
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!groupId) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        loadOverview({ silent: true });
      }
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [groupId, loadOverview]);

  useEffect(() => {
    if (!groupId) {
      return undefined;
    }
    return subscribeGroupContentChanges(
      groupId,
      ['all', 'ranks', 'badges', 'stages', 'activities'],
      () => {
        loadOverview({ silent: true });
      },
    );
  }, [groupId, loadOverview]);

  const openCreateModal = useCallback(async (raceToEdit = null) => {
    setEditingRace(raceToEdit);
    setCreateModalOpen(true);
    if (!groupId) {
      return;
    }
    setLoadingOptions(true);
    const result = await fetchRankingRewardOptions(groupId);
    if (result.ok && result.data) {
      setRewardOptions({
        ranks: result.data.ranks ?? [],
        items: result.data.items ?? [],
      });
    } else {
      showError(result.error || 'Nie udało się wczytać rang i przedmiotów grupy.');
    }
    setLoadingOptions(false);
  }, [groupId, showError]);

  const handleSubmitRace = async (payload) => {
    if (!groupId) {
      return 'Brak identyfikatora grupy.';
    }
    setSubmittingForm(true);
    const result = editingRace
      ? await updateRankingRace(groupId, editingRace.id, payload)
      : await createRankingRace(groupId, payload);
    setSubmittingForm(false);

    if (!result.ok) {
      return result.error || 'Nie udało się zapisać wyścigu.';
    }

    setCreateModalOpen(false);
    setEditingRace(null);
    showSuccess(editingRace ? 'Zapisano zmiany w wyścigu.' : 'Utworzono nowy wyścig.');
    await loadOverview({ silent: true });
    return null;
  };

  const handleStartRace = async (race) => {
    if (!groupId) {
      return;
    }
    setBusyRaceId(race.id);
    const result = await startRankingRace(groupId, race.id);
    setBusyRaceId(null);
    if (!result.ok) {
      showError(result.error || 'Nie udało się uruchomić wyścigu.');
      return;
    }
    showSuccess(`Wyścig „${race.title}” wystartował.`);
    await loadOverview({ silent: true });
  };

  const handleDeleteRace = async (race) => {
    if (!groupId) {
      return;
    }
    const confirmed = window.confirm(`Czy na pewno chcesz usunąć zaplanowany wyścig „${race.title}”?`);
    if (!confirmed) {
      return;
    }
    setBusyRaceId(race.id);
    const result = await deleteRankingRace(groupId, race.id);
    setBusyRaceId(null);
    if (!result.ok) {
      showError(result.error || 'Nie udało się usunąć wyścigu.');
      return;
    }
    showSuccess(`Wyścig „${race.title}” został usunięty.`);
    await loadOverview({ silent: true });
  };

  const handleConfirmFinish = async (awardRewards) => {
    if (!groupId || !finishTargetRace) {
      return;
    }
    setFinishingRace(true);
    const result = await finishRankingRace(groupId, finishTargetRace.id, awardRewards);
    setFinishingRace(false);
    if (!result.ok) {
      showError(result.error || 'Nie udało się zakończyć wyścigu.');
      return;
    }
    setFinishTargetRace(null);
    showSuccess(
      awardRewards
        ? 'Wyścig zakończony. Nagrody zostały przydzielone.'
        : 'Wyścig zakończony bez przydzielania nagród.',
    );
    await loadOverview({ silent: true });
  };

  const isLecturerView = Boolean(overview?.isLecturerView);
  const currencyMeta = overview?.currencyMeta ?? { name: null, emoji: null };
  const showMemberAvatars = overview?.showMemberAvatars ?? true;
  const activeRaces = overview?.activeRaces ?? [];
  const scheduledRaces = overview?.scheduledRaces ?? [];
  const latestFinishedRace = overview?.latestFinishedRace ?? null;
  const hasAnyRace = activeRaces.length > 0 || scheduledRaces.length > 0 || latestFinishedRace != null;

  const headerAction = isLecturerView ? (
    <Button type="button" variant="primary" size="md" onClick={() => openCreateModal(null)}>
      Utwórz wyścig
    </Button>
  ) : null;

  return (
    <SectionPageLayout
      title={nav.sectionTitle}
      subNavItems={nav.items}
      subNavAriaLabel={nav.ariaLabel}
      headerAction={headerAction}
      className="ranking-page"
    >
      {isLoading && !overview ? (
        <div className="ranking-page__state" role="status">
          <LoadingSpinner size="md" />
          <p className="ranking-page__state-text">Wczytywanie rankingów grupy...</p>
        </div>
      ) : errorMessage && !overview ? (
        <div className="ranking-page__error" role="alert">
          <p>{errorMessage}</p>
          <Button type="button" variant="secondary" size="md" onClick={() => loadOverview()}>
            Spróbuj ponownie
          </Button>
        </div>
      ) : !hasAnyRace ? (
        <div className="ranking-page__empty">
          <h2 className="ranking-page__empty-title">Brak wyścigów w tej grupie</h2>
          <p className="ranking-page__empty-text">
            {isLecturerView
              ? 'Utwórz pierwszy wyścig, aby ustawić kryterium wygranej, harmonogram i nagrody dla osób studiujących.'
              : 'Osoba prowadząca nie utworzyła jeszcze żadnego wyścigu w tej grupie.'}
          </p>
          {isLecturerView ? (
            <Button type="button" variant="primary" size="md" onClick={() => openCreateModal(null)}>
              Utwórz pierwszy wyścig
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="ranking-page__sections">
          {activeRaces.length > 0 ? (
            <section className="ranking-section" aria-label="Aktywne wyścigi">
              <div className="ranking-section__head">
                <h2 className="ranking-section__title">Aktywne wyścigi</h2>
                <span className="ranking-section__count">{activeRaces.length}</span>
              </div>
              <div className="ranking-section__list">
                {activeRaces.map((race) => (
                  <RankingRaceCard
                    key={race.id}
                    groupId={groupId}
                    race={race}
                    currencyName={currencyMeta.name}
                    currencySymbol={currencyMeta.emoji}
                    showMemberAvatars={showMemberAvatars}
                    isLecturerView={isLecturerView}
                    serverOffsetMs={serverOffsetMs}
                    refreshKey={refreshKey}
                    onFinish={() => setFinishTargetRace(race)}
                    onRefresh={() => loadOverview({ silent: true })}
                    busy={busyRaceId === race.id}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {scheduledRaces.length > 0 ? (
            <section className="ranking-section" aria-label="Nadchodzące wyścigi">
              <div className="ranking-section__head">
                <h2 className="ranking-section__title">Nadchodzące wyścigi</h2>
                <span className="ranking-section__count">{scheduledRaces.length}</span>
              </div>
              <div className="ranking-section__list">
                {scheduledRaces.map((race) => (
                  <RankingRaceCard
                    key={race.id}
                    groupId={groupId}
                    race={race}
                    currencyName={currencyMeta.name}
                    currencySymbol={currencyMeta.emoji}
                    showMemberAvatars={showMemberAvatars}
                    isLecturerView={isLecturerView}
                    serverOffsetMs={serverOffsetMs}
                    onStart={() => handleStartRace(race)}
                    onEdit={() => openCreateModal(race)}
                    onDelete={() => handleDeleteRace(race)}
                    onRefresh={() => loadOverview({ silent: true })}
                    busy={busyRaceId === race.id}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {latestFinishedRace ? (
            <section className="ranking-section ranking-section--finished" aria-label="Ostatni zakończony wyścig">
              <div className="ranking-section__head">
                <h2 className="ranking-section__title">Ostatni zakończony wyścig</h2>
                {overview?.hasHistory && groupId ? (
                  <Link to={groupRankingHistoryPath(groupId)} className="ranking-section__history-link">
                    Zobacz starsze w historii ({overview.historyCount})
                  </Link>
                ) : null}
              </div>
              <RankingRaceCard
                groupId={groupId}
                race={latestFinishedRace}
                currencyName={currencyMeta.name}
                currencySymbol={currencyMeta.emoji}
                showMemberAvatars={showMemberAvatars}
                isLecturerView={isLecturerView}
                serverOffsetMs={serverOffsetMs}
                refreshKey={refreshKey}
              />
            </section>
          ) : null}
        </div>
      )}

      <CreateRaceModal
        isOpen={createModalOpen}
        editingRace={editingRace}
        ranks={rewardOptions.ranks}
        items={rewardOptions.items}
        currencySymbol={currencyMeta.emoji}
        currencyName={currencyMeta.name}
        loadingOptions={loadingOptions}
        submitting={submittingForm}
        onClose={() => {
          if (!submittingForm) {
            setCreateModalOpen(false);
            setEditingRace(null);
          }
        }}
        onSubmit={handleSubmitRace}
      />

      <FinishRaceModal
        isOpen={finishTargetRace != null}
        race={finishTargetRace}
        submitting={finishingRace}
        onClose={() => {
          if (!finishingRace) {
            setFinishTargetRace(null);
          }
        }}
        onConfirm={handleConfirmFinish}
      />
    </SectionPageLayout>
  );
}
