/**
 * @file RankingRaceCard.jsx
 * @description Karta pojedynczego wyścigu (zaplanowanego, aktywnego lub zakończonego).
 */

import { useState } from 'react';
import { Button, CurrencyIcon, Divider, TexturedSurface } from '../../../../components/ui/index.js';
import {
  formatFinishReason,
  formatRaceCriterionText,
  formatRankingDateTime,
  getRaceStatusMeta,
  isCurrencyCriterion,
} from '../rankingHelpers.js';
import RankingCountdown from './RankingCountdown.jsx';
import RankingLeaderboardTable from './RankingLeaderboardTable.jsx';
import RankingRewardsSummary from './RankingRewardsSummary.jsx';

/**
 * @param {Object} props
 * @param {string | number} props.groupId
 * @param {object} props.race
 * @param {string | null | undefined} [props.currencyName]
 * @param {string | null | undefined} [props.currencySymbol]
 * @param {boolean} [props.showMemberAvatars=true]
 * @param {boolean} [props.isLecturerView=false]
 * @param {number} [props.serverOffsetMs=0]
 * @param {number} [props.refreshKey=0]
 * @param {boolean} [props.defaultExpanded=true]
 * @param {boolean} [props.collapsible=false]
 * @param {() => void} [props.onStart]
 * @param {() => void} [props.onEdit]
 * @param {() => void} [props.onDelete]
 * @param {() => void} [props.onFinish]
 * @param {() => void} [props.onRefresh]
 * @param {boolean} [props.busy=false]
 */
export default function RankingRaceCard({
  groupId,
  race,
  currencyName,
  currencySymbol,
  showMemberAvatars = true,
  isLecturerView = false,
  serverOffsetMs = 0,
  refreshKey = 0,
  defaultExpanded = true,
  collapsible = false,
  onStart,
  onEdit,
  onDelete,
  onFinish,
  onRefresh,
  busy = false,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const statusMeta = getRaceStatusMeta(race.status);
  const isScheduled = race.status === 'scheduled';
  const isActive = race.status === 'active';
  const isFinished = race.status === 'finished_awarded' || race.status === 'finished_no_rewards';
  const finishReasonLabel = formatFinishReason(race.finishReason);
  const showTable = !isScheduled && expanded;

  const formattedScheduledStart = formatRankingDateTime(race.scheduledStartAt);
  const formattedStartedAt = formatRankingDateTime(race.startedAt);
  const formattedEndsAt = formatRankingDateTime(race.endsAt);
  const formattedFinishedAt = formatRankingDateTime(race.finishedAt);

  return (
    <TexturedSurface className="ranking-card-surface">
      <article className={`ranking-card ranking-card--${statusMeta.tone}`}>
        <div className="ranking-card__header">
          <div className="ranking-card__title-block">
            <div className="ranking-card__status-row">
              <span className={`ranking-pill ranking-pill--${statusMeta.tone}`}>
                {statusMeta.label}
              </span>
              <span className="ranking-card__criterion">
                {formatRaceCriterionText(race, currencyName)}
                {isCurrencyCriterion(race.criterionType) && race.targetValue != null ? (
                  <CurrencyIcon symbol={currencySymbol || undefined} size="sm" />
                ) : null}
              </span>
            </div>
            <h2 className="ranking-card__title">{race.title}</h2>
            {race.description ? (
              <p className="ranking-card__description">{race.description}</p>
            ) : null}
          </div>

          <div className="ranking-card__side">
            {isScheduled && race.scheduledStartAt ? (
              <RankingCountdown
                targetIso={race.scheduledStartAt}
                serverOffsetMs={serverOffsetMs}
                label="Start za"
                onExpire={onRefresh}
              />
            ) : null}

            {isActive && race.endsAt ? (
              <RankingCountdown
                targetIso={race.endsAt}
                serverOffsetMs={serverOffsetMs}
                label="Do końca"
                onExpire={onRefresh}
              />
            ) : null}

            {isLecturerView && (isScheduled || isActive) ? (
              <div className="ranking-card__actions">
                {isScheduled ? (
                  <>
                    <Button type="button" variant="primary" size="sm" onClick={onStart} disabled={busy}>
                      Wystartuj wyścig
                    </Button>
                    <Button type="button" variant="secondary" size="sm" onClick={onEdit} disabled={busy}>
                      Edytuj
                    </Button>
                    <Button type="button" variant="secondary" size="sm" onClick={onDelete} disabled={busy}>
                      Usuń
                    </Button>
                  </>
                ) : null}
                {isActive ? (
                  <Button type="button" variant="secondary" size="sm" onClick={onFinish} disabled={busy}>
                    Zakończ wyścig
                  </Button>
                ) : null}
              </div>
            ) : null}

            {collapsible && !isScheduled ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setExpanded((prev) => !prev)}
              >
                {expanded ? 'Ukryj tabelę' : 'Pokaż tabelę'}
              </Button>
            ) : null}
          </div>
        </div>

        <div className="ranking-card__dates">
          {isScheduled && !formattedScheduledStart ? (
            <span className="ranking-card__date-item">Start: ręczny (po uruchomieniu przez prowadzącego)</span>
          ) : null}
          {formattedScheduledStart && isScheduled ? (
            <span className="ranking-card__date-item">Planowany start: {formattedScheduledStart}</span>
          ) : null}
          {formattedStartedAt ? (
            <span className="ranking-card__date-item">Rozpoczęto: {formattedStartedAt}</span>
          ) : null}
          {formattedEndsAt && !isFinished ? (
            <span className="ranking-card__date-item">Planowany koniec: {formattedEndsAt}</span>
          ) : null}
          {formattedFinishedAt ? (
            <span className="ranking-card__date-item">Zakończono: {formattedFinishedAt}</span>
          ) : null}
          {isFinished && finishReasonLabel ? (
            <span className="ranking-card__date-item">{finishReasonLabel}</span>
          ) : null}
          <span className="ranking-card__date-item">
            Nagradzane miejsca: {race.winnerCount === 3 ? '1, 2 i 3' : '1. miejsce'}
          </span>
        </div>

        <RankingRewardsSummary
          rewards={race.rewards}
          winnerCount={race.winnerCount}
          currencySymbol={currencySymbol}
        />

        {isScheduled ? (
          <div className="ranking-card__scheduled-note">
            Wyścig jeszcze nie wystartował. Tabela uczestników pojawi się automatycznie po jego rozpoczęciu.
          </div>
        ) : null}

        {isFinished && race.status === 'finished_awarded' && Array.isArray(race.winners) && race.winners.length > 0 ? (
          <div className="ranking-winners">
            <span className="ranking-winners__heading">Zwycięzcy</span>
            <ul className="ranking-winners__list">
              {race.winners.map((winner) => {
                const legalName = isLecturerView
                  ? [winner.studentName, winner.studentSurname].filter(Boolean).join(' ').trim()
                  : '';
                return (
                  <li key={`${winner.place}-${winner.studentAccountId}`} className={`ranking-winners__item ranking-winners__item--place-${winner.place}`}>
                    <span className={`ranking-pos-badge ranking-pos-badge--${winner.place}`}>{winner.place}</span>
                    <span className="ranking-winners__name">
                      {winner.nickname}
                      {legalName && legalName !== winner.nickname ? ` (${legalName})` : ''}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {showTable ? (
          <>
            <Divider className="ranking-card__divider" />
            <RankingLeaderboardTable
              groupId={groupId}
              race={race}
              currencySymbol={currencySymbol}
              showMemberAvatars={showMemberAvatars}
              isLecturerView={isLecturerView}
              refreshKey={refreshKey}
              onRaceStatusChanged={onRefresh}
            />
          </>
        ) : null}
      </article>
    </TexturedSurface>
  );
}
