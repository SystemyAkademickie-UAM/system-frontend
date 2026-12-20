/**
 * @file RankingHistoryContent.jsx
 * @description Strona historii starszych zakończonych wyścigów (/groups/:groupId/ranking/history).
 */

import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SectionPageLayout from '../../../components/layout/sectionPage/SectionPageLayout.jsx';
import { Button, LoadingSpinner, Pagination } from '../../../components/ui/index.js';
import useGroupSubNav from '../../../navigation/useGroupSubNav.js';
import { groupRankingPath } from '../../../routes/pathRegistry.js';
import { fetchGroupRankingsHistory } from '../../../services/ranking.api.js';
import RankingRaceCard from './components/RankingRaceCard.jsx';
import './Ranking.css';

const HISTORY_PAGE_SIZE = 10;

export default function RankingHistoryContent() {
  const { groupId } = useParams();
  const nav = useGroupSubNav('group-ranking');

  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const loadHistory = useCallback(async () => {
    if (!groupId) {
      return;
    }
    setIsLoading(true);
    setErrorMessage('');
    const result = await fetchGroupRankingsHistory(groupId, { page, limit: HISTORY_PAGE_SIZE });
    if (result.ok && result.data) {
      setData(result.data);
    } else {
      setErrorMessage(result.error || 'Nie udało się pobrać historii rankingów.');
    }
    setIsLoading(false);
  }, [groupId, page]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const items = data?.items ?? [];
  const currencyMeta = data?.currencyMeta ?? { name: null, emoji: null };
  const showMemberAvatars = data?.showMemberAvatars ?? true;
  const isLecturerView = Boolean(data?.isLecturerView);

  return (
    <SectionPageLayout
      title={nav.sectionTitle}
      subNavItems={nav.items}
      subNavAriaLabel={nav.ariaLabel}
      className="ranking-page"
    >
      {isLoading && !data ? (
        <div className="ranking-page__state" role="status">
          <LoadingSpinner size="md" />
          <p className="ranking-page__state-text">Wczytywanie historii wyścigów...</p>
        </div>
      ) : errorMessage && !data ? (
        <div className="ranking-page__error" role="alert">
          <p>{errorMessage}</p>
          <Button type="button" variant="secondary" size="md" onClick={loadHistory}>
            Spróbuj ponownie
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="ranking-page__empty">
          <h2 className="ranking-page__empty-title">Brak starszych zakończonych wyścigów</h2>
          <p className="ranking-page__empty-text">
            Ostatni zakończony wyścig jest zawsze widoczny na dole zakładki Wyścigi. Starsze wyścigi pojawią się tutaj automatycznie.
          </p>
          {groupId ? (
            <Link to={groupRankingPath(groupId)} className="ranking-section__history-link">
              Wróć do aktualnych wyścigów
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="ranking-page__sections">
          <div className="ranking-section__list">
            {items.map((race) => (
              <RankingRaceCard
                key={race.id}
                groupId={groupId}
                race={race}
                currencyName={currencyMeta.name}
                currencySymbol={currencyMeta.emoji}
                showMemberAvatars={showMemberAvatars}
                isLecturerView={isLecturerView}
                collapsible
                defaultExpanded={false}
              />
            ))}
          </div>

          {(data?.totalPages ?? 1) > 1 ? (
            <div className="ranking-page__pagination">
              <Pagination
                totalPages={data.totalPages}
                page={data.page}
                onPageChange={(nextPage) => setPage(nextPage)}
                ariaLabel="Strony historii wyścigów"
              />
            </div>
          ) : null}
        </div>
      )}
    </SectionPageLayout>
  );
}
