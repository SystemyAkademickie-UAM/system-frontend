/**
 * @file StudentHistoryPanel.jsx
 * @description Współdzielony komponent historii zdarzeń studenta (używany w /profile/history, /student-profile/:id/history oraz w modalu na /members).
 */

import { useCallback, useEffect, useState } from 'react';
import { Button, LoadingSpinner, Pagination } from '../../../components/ui/index.js';
import { fetchStudentHistory } from '../../../services/backlog.api.js';
import { formatBacklogNotification, formatNotificationDate } from '../../../utils/notifications/formatBacklogNotification.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import './StudentHistoryPanel.css';

const HISTORY_PAGE_SIZE = 15;

const CATEGORIES = [
  { id: 'all', polish: 'Wszystkie', english: 'All' },
  { id: 'ranks', polish: 'Rangi', english: 'Ranks' },
  { id: 'badges', polish: 'Odznaki', english: 'Badges' },
  { id: 'activities', polish: 'Aktywności', english: 'Activities' },
  { id: 'shop', polish: 'Sklep i przedmioty', english: 'Shop & items' },
  { id: 'rankings', polish: 'Rankingi', english: 'Rankings' },
  { id: 'economy', polish: 'Waluta i życia', english: 'Currency & lives' },
];

const LABELS = {
  polish: {
    loading: 'Wczytywanie historii...',
    empty: 'Brak zdarzeń w wybranej kategorii.',
    retry: 'Spróbuj ponownie',
    refresh: 'Odśwież',
    refreshing: 'Odświeżanie...',
    totalPrefix: 'Liczba wpisów',
    paginationAria: 'Strony historii użytkownika',
    colDate: 'Data',
    colType: 'Typ',
    colEvent: 'Zdarzenie',
  },
  english: {
    loading: 'Loading history...',
    empty: 'No events found in this category.',
    retry: 'Retry',
    refresh: 'Refresh',
    refreshing: 'Refreshing...',
    totalPrefix: 'Entries',
    paginationAria: 'User history pages',
    colDate: 'Date',
    colType: 'Type',
    colEvent: 'Event',
  },
};

function resolveBadgeTone(type) {
  switch (type) {
    case 'RANK_UP':
    case 'INITIAL_RANK_ASSIGNED':
      return 'rank';
    case 'BADGE_EARNED':
      return 'badge';
    case 'STUDENT_BADGE_REVOKED':
      return 'danger';
    case 'RANKING_PODIUM_REACHED':
    case 'RANKING_REWARD_GRANTED':
      return 'ranking';
    case 'SHOP_PURCHASE':
    case 'ITEM_USED':
      return 'shop';
    case 'ACTIVITY_COMPLETED':
    case 'STAGE_COMPLETED':
      return 'activity';
    default:
      return 'default';
  }
}

/**
 * @param {Object} props
 * @param {string | number} props.groupId
 * @param {number | string | null} [props.studentAccountId=null]
 * @param {boolean} [props.compact=false]
 */
export default function StudentHistoryPanel({
  groupId,
  studentAccountId = null,
  compact = false,
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const t = LABELS[LANGUAGE] ?? LABELS.polish;

  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [state, setState] = useState({
    loading: true,
    refreshing: false,
    error: '',
    items: [],
    total: 0,
    totalPages: 1,
  });

  const loadHistory = useCallback(async ({ silent = false } = {}) => {
    if (!groupId) {
      return;
    }
    setState((prev) => ({
      ...prev,
      loading: !silent && prev.items.length === 0,
      refreshing: prev.items.length > 0,
      error: '',
    }));

    const result = await fetchStudentHistory(groupId, {
      studentAccountId,
      page,
      limit: HISTORY_PAGE_SIZE,
      category,
    });

    if (result.ok) {
      setState({
        loading: false,
        refreshing: false,
        error: '',
        items: result.items,
        total: result.total,
        totalPages: result.totalPages,
      });
    } else {
      setState((prev) => ({
        ...prev,
        loading: false,
        refreshing: false,
        error: result.error || 'Nie udało się pobrać historii użytkownika.',
      }));
    }
  }, [groupId, studentAccountId, page, category]);

  useEffect(() => {
    setPage(1);
  }, [studentAccountId, category]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className={['student-history-panel', compact ? 'student-history-panel--compact' : ''].filter(Boolean).join(' ')}>
      <div className="student-history-panel__toolbar">
        <div className="student-history-panel__filters" role="tablist" aria-label="Filtr kategorii historii">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={[
                  'student-history-panel__chip',
                  active ? 'student-history-panel__chip--active' : '',
                ].filter(Boolean).join(' ')}
                onClick={() => setCategory(cat.id)}
              >
                {cat[LANGUAGE] ?? cat.polish}
              </button>
            );
          })}
        </div>

        <div className="student-history-panel__actions">
          <span className="student-history-panel__count">
            {t.totalPrefix}: {state.total}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => loadHistory({ silent: true })}
            disabled={state.loading || state.refreshing}
          >
            {state.refreshing ? t.refreshing : t.refresh}
          </Button>
        </div>
      </div>

      {state.loading ? (
        <div className="student-history-panel__state" role="status">
          <LoadingSpinner size="sm" />
          <span>{t.loading}</span>
        </div>
      ) : state.error && state.items.length === 0 ? (
        <div className="student-history-panel__state student-history-panel__state--error" role="alert">
          <span>{state.error}</span>
          <Button type="button" variant="secondary" size="sm" onClick={() => loadHistory()}>
            {t.retry}
          </Button>
        </div>
      ) : state.items.length === 0 ? (
        <div className="student-history-panel__state">
          <span>{t.empty}</span>
        </div>
      ) : (
        <>
          <div className="student-history-panel__table-wrap">
            <table className="student-history-panel__table">
              <thead>
                <tr>
                  <th scope="col" className="student-history-panel__th student-history-panel__th--date">{t.colDate}</th>
                  <th scope="col" className="student-history-panel__th student-history-panel__th--type">{t.colType}</th>
                  <th scope="col" className="student-history-panel__th">{t.colEvent}</th>
                </tr>
              </thead>
              <tbody>
                {state.items.map((item) => {
                  const formatted = formatBacklogNotification(groupId, item, true, LANGUAGE);
                  const tone = resolveBadgeTone(item.type);
                  return (
                    <tr key={item.id} className="student-history-panel__row">
                      <td className="student-history-panel__td student-history-panel__td--date">
                        {formatNotificationDate(item.date)}
                      </td>
                      <td className="student-history-panel__td student-history-panel__td--type">
                        <span className={`student-history-panel__tag student-history-panel__tag--${tone}`}>
                          {formatted.typeLabel}
                        </span>
                      </td>
                      <td className="student-history-panel__td">
                        <div className="student-history-panel__event">
                          <span className="student-history-panel__event-title">{formatted.title}</span>
                          {formatted.message ? (
                            <span className="student-history-panel__event-details">{formatted.message}</span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {state.totalPages > 1 ? (
            <div className="student-history-panel__pagination">
              <Pagination
                totalPages={state.totalPages}
                page={page}
                onPageChange={(nextPage) => setPage(nextPage)}
                ariaLabel={t.paginationAria}
              />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
