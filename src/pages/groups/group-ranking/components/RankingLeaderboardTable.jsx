/**
 * @file RankingLeaderboardTable.jsx
 * @description Paginowana tabela uczestników wyścigu (10 na stronę) z automatycznym odświeżaniem.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  CurrencyDisplay,
  LoadingSpinner,
  Pagination,
  PlayerAvatar,
} from '../../../../components/ui/index.js';
import { fetchRankingRaceLeaderboard } from '../../../../services/ranking.api.js';
import { getScoreColumnLabel, isCurrencyCriterion, isRankCriterion } from '../rankingHelpers.js';

const PAGE_SIZE = 10;
const AUTO_REFRESH_MS = 30_000;

/**
 * @param {Object} props
 * @param {string | number} props.groupId
 * @param {object} props.race
 * @param {string | null | undefined} [props.currencySymbol]
 * @param {boolean} [props.showMemberAvatars=true]
 * @param {boolean} [props.isLecturerView=false]
 * @param {number} [props.refreshKey=0]
 * @param {() => void} [props.onRaceStatusChanged]
 */
export default function RankingLeaderboardTable({
  groupId,
  race,
  currencySymbol,
  showMemberAvatars = true,
  isLecturerView = false,
  refreshKey = 0,
  onRaceStatusChanged,
}) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({
    loading: true,
    refreshing: false,
    error: '',
    data: null,
  });

  const isActive = race.status === 'active';
  const isFinished = race.status === 'finished_awarded' || race.status === 'finished_no_rewards';

  const loadLeaderboard = useCallback(async ({ silent = false } = {}) => {
    if (!groupId || !race?.id) {
      return;
    }
    setState((prev) => ({
      ...prev,
      loading: !silent && !prev.data,
      refreshing: !silent && Boolean(prev.data),
      error: '',
    }));

    const result = await fetchRankingRaceLeaderboard(groupId, race.id, { page, limit: PAGE_SIZE });
    if (result.ok && result.data) {
      setState({ loading: false, refreshing: false, error: '', data: result.data });
      if (isActive && result.data.status !== 'active') {
        onRaceStatusChanged?.();
      }
    } else {
      setState((prev) => ({
        ...prev,
        loading: false,
        refreshing: false,
        error: result.error || 'Nie udało się pobrać tabeli rankingu.',
      }));
    }
  }, [groupId, race?.id, page, isActive, onRaceStatusChanged]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard, refreshKey]);

  useEffect(() => {
    if (!isActive) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        loadLeaderboard({ silent: true });
      }
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [isActive, loadLeaderboard]);

  const data = state.data;
  const items = data?.items ?? [];
  const myEntry = data?.myEntry ?? null;
  const isMyEntryVisibleOnPage = myEntry != null && items.some((row) => row.studentAccountId === myEntry.studentAccountId);
  const scoreHeader = getScoreColumnLabel(race.criterionType);

  const renderScore = (entry) => {
    if (isCurrencyCriterion(race.criterionType)) {
      return (
        <CurrencyDisplay
          amount={entry.scoreValue}
          symbol={currencySymbol || undefined}
          size="sm"
        />
      );
    }
    if (isRankCriterion(race.criterionType)) {
      return (
        <span className="ranking-table__rank-cell">
          {entry.rankName || 'Brak rangi'}
          {entry.scoreValue >= 0 ? (
            <span className="ranking-table__rank-points"> ({entry.scoreValue} pkt)</span>
          ) : null}
        </span>
      );
    }
    return <span className="ranking-table__score-num">{entry.scoreValue}</span>;
  };

  const renderStatus = (entry) => {
    if (isFinished) {
      if (race.status === 'finished_awarded' && entry.isWinner && entry.winnerPlace != null) {
        return <span className={`ranking-pill ranking-pill--place-${entry.winnerPlace}`}>Nagrodzone {entry.winnerPlace}. miejsce</span>;
      }
      if (entry.winnerPlace != null && race.status === 'finished_no_rewards') {
        return <span className="ranking-pill ranking-pill--muted">{entry.winnerPlace}. miejsce (bez nagrody)</span>;
      }
      return <span className="ranking-table__status-muted">Zakończono</span>;
    }

    if (entry.winnerPlace != null) {
      return (
        <span className={`ranking-pill ranking-pill--place-${entry.winnerPlace}`}>
          Cel osiągnięty ({entry.winnerPlace}.)
        </span>
      );
    }
    if (entry.targetReached) {
      return <span className="ranking-pill ranking-pill--active">Cel osiągnięty</span>;
    }
    return <span className="ranking-table__status-muted">W trakcie</span>;
  };

  const renderRewardsGranted = (entry) => {
    if (!isFinished || race.status !== 'finished_awarded' || !entry.isWinner) {
      return <span className="ranking-table__status-muted">-</span>;
    }
    const parts = [];
    if (entry.rewardCurrencyGranted > 0) {
      parts.push(
        <CurrencyDisplay
          key="currency"
          amount={`+${entry.rewardCurrencyGranted}`}
          symbol={currencySymbol || undefined}
          size="sm"
        />,
      );
    }
    for (const [idx, item] of (entry.rewardItemsGranted ?? []).entries()) {
      parts.push(
        <span key={`${item.itemId ?? item.itemName}-${idx}`} className="ranking-table__reward-tag">
          {item.itemName}
          {item.quantity > 1 ? ` x${item.quantity}` : ''}
        </span>,
      );
    }
    if (parts.length === 0) {
      return <span className="ranking-table__status-muted">-</span>;
    }
    return <div className="ranking-table__rewards-cell">{parts}</div>;
  };

  if (state.loading) {
    return (
      <div className="ranking-table__state">
        <LoadingSpinner size="sm" />
        <span>Wczytywanie tabeli uczestników...</span>
      </div>
    );
  }

  if (state.error && !data) {
    return (
      <div className="ranking-table__state ranking-table__state--error" role="alert">
        <span>{state.error}</span>
        <Button type="button" variant="secondary" size="sm" onClick={() => loadLeaderboard()}>
          Spróbuj ponownie
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="ranking-table__state">
        <span>Brak zapisanych osób studiujących w tej grupie.</span>
      </div>
    );
  }

  return (
    <div className="ranking-table">
      <div className="ranking-table__toolbar">
        <span className="ranking-table__meta">
          Uczestnicy: {data?.total ?? items.length}
          {isActive ? ' · sortowanie według kryterium wygranej' : ' · zapisany wynik końcowy'}
        </span>
        {isActive ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => loadLeaderboard()}
            disabled={state.refreshing}
          >
            {state.refreshing ? 'Odświeżanie...' : 'Odśwież tabelę'}
          </Button>
        ) : null}
      </div>

      {!isLecturerView && myEntry && !isMyEntryVisibleOnPage ? (
        <div className="ranking-table__my-summary">
          <span>Twoja pozycja: <strong>{myEntry.position}. miejsce</strong></span>
          <span>{scoreHeader}: {renderScore(myEntry)}</span>
        </div>
      ) : null}

      <div className="ranking-table__scroll">
        <table className="ranking-table__grid">
          <thead>
            <tr>
              <th scope="col" className="ranking-table__th ranking-table__th--pos">Miejsce</th>
              <th scope="col" className="ranking-table__th">Uczestnik</th>
              <th scope="col" className="ranking-table__th ranking-table__th--score">{scoreHeader}</th>
              <th scope="col" className="ranking-table__th">Status</th>
              {isFinished && race.status === 'finished_awarded' ? (
                <th scope="col" className="ranking-table__th">Przyznana nagroda</th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {items.map((entry) => {
              const legalName = isLecturerView
                ? [entry.studentName, entry.studentSurname].filter(Boolean).join(' ').trim()
                : '';
              const showLegalName = Boolean(legalName && legalName !== entry.nickname);
              return (
                <tr
                  key={entry.studentAccountId}
                  className={[
                    'ranking-table__row',
                    entry.isCurrentUser ? 'ranking-table__row--me' : '',
                    entry.position <= 3 ? `ranking-table__row--top-${entry.position}` : '',
                  ].filter(Boolean).join(' ')}
                >
                  <td className="ranking-table__td ranking-table__td--pos">
                    <span className={`ranking-pos-badge ranking-pos-badge--${entry.position <= 3 ? entry.position : 'default'}`}>
                      {entry.position}
                    </span>
                  </td>
                  <td className="ranking-table__td">
                    <div className="ranking-table__participant">
                      {showMemberAvatars ? (
                        <PlayerAvatar
                          nickname={entry.nickname}
                          avatarUrl={entry.avatarUrl || undefined}
                          size="sm"
                        />
                      ) : null}
                      <div className="ranking-table__identity">
                        <span className="ranking-table__nickname">
                          {entry.nickname}
                          {entry.isCurrentUser ? <span className="ranking-table__me-tag">Ty</span> : null}
                        </span>
                        {showLegalName ? (
                          <span className="ranking-table__legal-name">{legalName}</span>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="ranking-table__td ranking-table__td--score">
                    {renderScore(entry)}
                  </td>
                  <td className="ranking-table__td">{renderStatus(entry)}</td>
                  {isFinished && race.status === 'finished_awarded' ? (
                    <td className="ranking-table__td">{renderRewardsGranted(entry)}</td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {(data?.totalPages ?? 1) > 1 ? (
        <div className="ranking-table__pagination">
          <Pagination
            totalPages={data.totalPages}
            page={data.page}
            onPageChange={(nextPage) => setPage(nextPage)}
            ariaLabel="Strony tabeli rankingu"
          />
        </div>
      ) : null}
    </div>
  );
}
