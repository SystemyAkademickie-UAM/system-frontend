/**
 * @file GroupReportStudentModal.jsx
 * @description Okno szczegółów uczestnika w raporcie grupy: aktywności wg etapów, odznaki, przedmioty i historia.
 */

import { useState } from 'react';
import { AssetSvg, CurrencyDisplay, Modal } from '../../../components/ui/index.js';
import { SVG_ICONS } from '../../../constants/svgIcons.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { COMPLETED_STATUS, formatLives, formatReportDateTime, groupStudentActivitiesByStage } from './groupReportModel.js';

const MODALSUBTITLE__TEXTLABEL = { polish: 'Szczegóły uczestnika', english: 'Participant details' };
const RANKLABEL__TEXTLABEL = { polish: 'Ranga', english: 'Rank' };
const NORANK__TEXTLABEL = { polish: 'Bez rangi', english: 'No rank' };
const CURRENCYLABEL__TEXTLABEL = { polish: 'Waluta (zdobyto łącznie)', english: 'Currency (total earned)' };
const LIVESLABEL__TEXTLABEL = { polish: 'Życia (utracone)', english: 'Lives (lost)' };
const ACTIVITIESTITLE__TEXTLABEL = { polish: 'Aktywności', english: 'Activities' };
const COMPLETEDON__TEXTLABEL = { polish: 'zaliczono', english: 'completed' };
const NOTCOMPLETED__TEXTLABEL = { polish: 'niezaliczone', english: 'not completed' };
const REWARDLABEL__TEXTLABEL = { polish: 'Nagroda', english: 'Reward' };
const HIDDENACTIVITY__TEXTLABEL = { polish: 'ukryta', english: 'hidden' };
const NOACTIVITIES__TEXTLABEL = { polish: 'Brak aktywności w grupie.', english: 'No activities in this group.' };
const BADGESTITLE__TEXTLABEL = { polish: 'Odznaki', english: 'Badges' };
const SECRETBADGE__TEXTLABEL = { polish: 'tajna', english: 'secret' };
const NOBADGES__TEXTLABEL = { polish: 'Brak odznak.', english: 'No badges.' };
const OWNEDTITLE__TEXTLABEL = { polish: 'Posiadane przedmioty', english: 'Owned items' };
const NOOWNED__TEXTLABEL = { polish: 'Brak przedmiotów.', english: 'No items.' };
const PURCHASEDTITLE__TEXTLABEL = { polish: 'Historia zakupów', english: 'Purchase history' };
const NOPURCHASES__TEXTLABEL = { polish: 'Brak zakupów.', english: 'No purchases.' };
const USEDTITLE__TEXTLABEL = { polish: 'Historia użyć', english: 'Usage history' };
const NOUSES__TEXTLABEL = { polish: 'Brak użyć.', english: 'No uses.' };

function HistoryList({ entries, emptyLabel, renderEntry }) {
  if (entries.length === 0) {
    return <p className="group-report__empty">{emptyLabel}</p>;
  }
  return (
    <ul className="group-report__modal-list">
      {entries.map((entry, index) => (
        <li key={`${entry.at}-${entry.itemId ?? 'x'}-${index}`}>{renderEntry(entry)}</li>
      ))}
    </ul>
  );
}

/**
 * @param {{ isOpen: boolean, student: object | null, report: object, onClose: () => void }} props
 */
export default function GroupReportStudentModal({ isOpen, student, report, onClose }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);

  if (!student) {
    return null;
  }

  const { group } = report;
  const stageGroups = groupStudentActivitiesByStage(report, student);
  const badges = student.badges ?? [];
  const owned = student.items?.owned ?? [];
  const purchased = student.items?.purchased ?? [];
  const usedHistory = student.items?.usedHistory ?? [];
  const title = [student.name, student.surname].filter(Boolean).join(' ') || student.nickname;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={`${MODALSUBTITLE__TEXTLABEL[LANGUAGE]}${student.nickname ? ` · @${student.nickname}` : ''}`}
      size="lg"
      showFooter={false}
      className="group-report__modal"
    >
      <div className="group-report__modal-body">
        <dl className="group-report__modal-summary">
          <div>
            <dt>{RANKLABEL__TEXTLABEL[LANGUAGE]}</dt>
            <dd>{student.rank?.name ?? NORANK__TEXTLABEL[LANGUAGE]}</dd>
          </div>
          <div>
            <dt>{CURRENCYLABEL__TEXTLABEL[LANGUAGE]}</dt>
            <dd>
              <CurrencyDisplay amount={student.currency} symbol={group.currencyEmoji || undefined} size="sm" />
              <span className="group-report__muted"> ({student.totalEarned})</span>
            </dd>
          </div>
          {group.livesEnabled ? (
            <div>
              <dt>{group.livesLabel || LIVESLABEL__TEXTLABEL[LANGUAGE]}</dt>
              <dd>{formatLives(student.lives, student.livesLost)}</dd>
            </div>
          ) : null}
        </dl>

        <h3 className="group-report__modal-title">{ACTIVITIESTITLE__TEXTLABEL[LANGUAGE]}</h3>
        {report.activities.length === 0 ? (
          <p className="group-report__empty">{NOACTIVITIES__TEXTLABEL[LANGUAGE]}</p>
        ) : (
          stageGroups.map((stage) => (
            <section key={stage.stageId} className="group-report__modal-stage" aria-label={stage.stageName}>
              <h4 className="group-report__modal-stage-title">{stage.stageName}</h4>
              <ul className="group-report__modal-list">
                {stage.rows.map(({ activity, result }) => {
                  const isCompleted = result?.status === COMPLETED_STATUS;
                  return (
                    <li key={activity.id} className={isCompleted ? 'group-report__done' : undefined}>
                      <span aria-hidden="true">{isCompleted ? '✓' : '–'}</span>{' '}
                      {activity.name}
                      {activity.isVisible ? null : (
                        <span className="group-report__tag group-report__tag--muted">{HIDDENACTIVITY__TEXTLABEL[LANGUAGE]}</span>
                      )}
                      <span className="group-report__muted">
                        {' · '}
                        {isCompleted
                          ? `${COMPLETEDON__TEXTLABEL[LANGUAGE]} ${formatReportDateTime(result.completedAt, LANGUAGE)}`.trim()
                          : NOTCOMPLETED__TEXTLABEL[LANGUAGE]}
                        {' · '}
                        {REWARDLABEL__TEXTLABEL[LANGUAGE]}: {isCompleted ? result.reward : activity.reward}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}

        <h3 className="group-report__modal-title">{BADGESTITLE__TEXTLABEL[LANGUAGE]}</h3>
        {badges.length === 0 ? (
          <p className="group-report__empty">{NOBADGES__TEXTLABEL[LANGUAGE]}</p>
        ) : (
          <ul className="group-report__modal-list">
            {badges.map((badge) => (
              <li key={badge.id}>
                {badge.isSecret ? (
                  <AssetSvg
                    name={SVG_ICONS.status.lock}
                    className="group-report__lock"
                    width={14}
                    height={14}
                    alt={SECRETBADGE__TEXTLABEL[LANGUAGE]}
                  />
                ) : null}
                {badge.name}
                <span className="group-report__muted"> · {badge.rarity}</span>
              </li>
            ))}
          </ul>
        )}

        <h3 className="group-report__modal-title">{OWNEDTITLE__TEXTLABEL[LANGUAGE]}</h3>
        {owned.length === 0 ? (
          <p className="group-report__empty">{NOOWNED__TEXTLABEL[LANGUAGE]}</p>
        ) : (
          <ul className="group-report__modal-list">
            {owned.map((item) => (
              <li key={item.itemId}>{item.name} × {item.quantity}</li>
            ))}
          </ul>
        )}

        <h3 className="group-report__modal-title">{PURCHASEDTITLE__TEXTLABEL[LANGUAGE]}</h3>
        <HistoryList
          entries={purchased}
          emptyLabel={NOPURCHASES__TEXTLABEL[LANGUAGE]}
          renderEntry={(entry) => (
            <>
              {entry.name}
              <span className="group-report__muted">
                {' · '}
                <CurrencyDisplay amount={entry.price} symbol={group.currencyEmoji || undefined} size="sm" />
                {' · '}
                {formatReportDateTime(entry.at, LANGUAGE)}
              </span>
            </>
          )}
        />

        <h3 className="group-report__modal-title">{USEDTITLE__TEXTLABEL[LANGUAGE]}</h3>
        <HistoryList
          entries={usedHistory}
          emptyLabel={NOUSES__TEXTLABEL[LANGUAGE]}
          renderEntry={(entry) => (
            <>
              {entry.name}
              <span className="group-report__muted"> · {formatReportDateTime(entry.at, LANGUAGE)}</span>
            </>
          )}
        />
      </div>
    </Modal>
  );
}
