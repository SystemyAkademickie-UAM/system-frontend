/**
 * @file MembersHomeContent.jsx
 * @description Główny komponent widoku strony dla obszaru MembersHomeContent.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useCallback, useMemo, useState } from 'react';

import { Link } from 'react-router-dom';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';

import { DataTable, CurrencyDisplay, LoadingSpinner, SearchBar, useToast, Button } from '../../../components/ui/index.js';
import { SVG_ICONS } from '../../../constants/svgIcons.js';
import SectionPageLayout from '../../../components/layout/sectionPage/SectionPageLayout.jsx';
import useGroupSubNav from '../../../navigation/useGroupSubNav.js';
import { groupStudentProfilePath } from '../../../routes/pathRegistry.js';
import '../../../components/page/PageUnavailable.css';
import '../../shared/groupSectionPage.css';
import './MembersHomeContent.css';
import { getAvatarImageClassName } from '../../../utils/avatarDisplay.js';
import { useGroupMembers } from './useGroupMembers.js';
import MembersTableRow from './MembersTableRow.jsx';
import { useGroupLives } from '../../../context/GroupLivesContext.jsx';
import LivesIcon from '../../../components/ui/Lives/LivesIcon.jsx';

import MemberBadgesModal from './modals/MemberBadgesModal.jsx';
import MemberCurrencyModal from './modals/MemberCurrencyModal.jsx';
import MemberGiftItemModal from './modals/MemberGiftItemModal.jsx';
import MemberTotalEarnedModal from './modals/MemberTotalEarnedModal.jsx';
import MemberDeleteModal from './modals/MemberDeleteModal.jsx';
import MemberProgressModal from './modals/MemberProgressModal.jsx';
import MemberRankModal from './modals/MemberRankModal.jsx';
import MemberHistoryModal from './modals/MemberHistoryModal.jsx';
import GroupSettingsHealthContentWindow from '../group-settings-health/GroupSettingsHealthContentWindow.jsx';

import './MembersHomeContent.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const PARTICIPANT_PROMOTED__TEXTLABEL = { polish: 'Uczestnik awansował na rangę: ${rankName}.', english: 'Participant promoted to rank: ${rankName}.' };
const CURRENCY_UPDATED__TEXTLABEL = { polish: 'Waluta uczestnika została zaktualizowana.', english: 'Participant currency has been updated.' };
const TOTAL_CURRENCY_UPDATED__TEXTLABEL = { polish: 'Zgromadzona waluta uczestnika została zaktualizowana.', english: 'Participant total earned currency has been updated.' };
const AUTO_RANK_ENABLED__TEXTLABEL = { polish: 'Włączono rangę automatyczną. Aktualna ranga: ${rankName}.', english: 'Automatic rank enabled. Current rank: ${rankName}.' };
const RANK_ASSIGNED__TEXTLABEL = { polish: 'Przyznano rangę: ${rankName}.', english: 'Rank assigned: ${rankName}.' };
const PARTICIPANT_REMOVED__TEXTLABEL = { polish: 'Uczestnik został usunięty z grupy.', english: 'Participant has been removed from the group.' };
const COLUMN_POSITION__TEXTLABEL = { polish: 'Numer', english: 'Number' };
const COLUMN_NICKNAME__TEXTLABEL = { polish: 'Ksywka', english: 'Nickname' };
const COLUMN_FIRST_NAME__TEXTLABEL = { polish: 'Imię', english: 'First name' };
const COLUMN_LAST_NAME__TEXTLABEL = { polish: 'Nazwisko', english: 'Last name' };
const COLUMN_EMAIL__TEXTLABEL = { polish: 'E-mail', english: 'E-mail' };
const COLUMN_RANK__TEXTLABEL = { polish: 'Ranga', english: 'Rank' };
const COLUMN_BADGES__TEXTLABEL = { polish: 'Odznaki', english: 'Badges' };
const COLUMN_CURRENCY__TEXTLABEL = { polish: 'Waluta', english: 'Currency' };
const COLUMN_TOTAL_CURRENCY__TEXTLABEL = { polish: 'Zgromadzona', english: 'Total earned' };
const ROW_DELETE_LABEL__TEXTLABEL = { polish: 'Usuń uczestnika', english: 'Remove participant' };
const ROW_BADGES_LABEL__TEXTLABEL = { polish: 'Przydziel odznakę', english: 'Assign badge' };
const ROW_BADGES_ARIA__TEXTLABEL = { polish: 'Przydziel odznakę uczestnikowi', english: 'Assign badge to participant' };
const ROW_PROGRESS_LABEL__TEXTLABEL = { polish: 'Edytuj postęp', english: 'Edit progress' };
const ROW_PROGRESS_ARIA__TEXTLABEL = { polish: 'Edytuj postęp uczestnika', english: 'Edit participant progress' };
const ROW_RANK_LABEL__TEXTLABEL = { polish: 'Zmień rangę', english: 'Change rank' };
const ROW_RANK_DESC__TEXTLABEL = { polish: 'Ustaw ręcznie rangę uczestnikowi.', english: 'Manually set participant rank.' };
const ROW_CURRENCY_LABEL__TEXTLABEL = { polish: 'Zarządzaj walutą', english: 'Manage currency' };
const ROW_CURRENCY_DESC__TEXTLABEL = { polish: 'Dodaj lub odejmij ręcznie walutę uczestnikowi.', english: 'Add or subtract participant currency manually.' };
const ROW_TOTAL_EARNED_LABEL__TEXTLABEL = { polish: 'Edytuj zgromadzoną walutę', english: 'Edit total earned currency' };
const ROW_TOTAL_EARNED_DESC__TEXTLABEL = { polish: 'Zmień tylko zgromadzoną walutę uczestnika.', english: 'Change only participant total earned currency.' };
const ROW_HISTORY_LABEL__TEXTLABEL = { polish: 'Historia użytkownika', english: 'User history' };
const ROW_HISTORY_DESC__TEXTLABEL = { polish: 'Podgląd rang, odznak, aktywności, zakupów i wyników w rankingach.', english: 'View ranks, badges, activities, purchases, and ranking results.' };
const ROW_GIFT_LABEL__TEXTLABEL = { polish: 'Sprezentuj przedmiot', english: 'Gift item' };
const ROW_GIFT_DESC__TEXTLABEL = { polish: 'Przekaż przedmiot jako prezent z opcjonalną wiadomością do odbioru przy wejściu do grupy.', english: 'Send an item as a gift with an optional message to claim on entering the group.' };
const GIFT_SENT_SUCCESS__TEXTLABEL = { polish: 'Prezent został wysłany. Osoba studiująca odbierze go po wejściu do grupy.', english: 'Gift sent. The student will claim it upon entering the group.' };
const SEARCH_PLACEHOLDER__TEXTLABEL = { polish: 'Szukaj członka grupy…', english: 'Search group member…' };
const SEARCH_ARIA_LABEL__TEXTLABEL = { polish: 'Szukaj członka grupy', english: 'Search group member' };
const LOADING_MESSAGE__TEXTLABEL = { polish: 'Ładowanie członków grupy…', english: 'Loading group members…' };
const EMPTY_MESSAGE__TEXTLABEL = { polish: 'Brak członków w tej grupie.', english: 'No members in this group.' };
const PAGINATION_ARIA_LABEL__TEXTLABEL = { polish: 'Nawigacja stron listy uczestników', english: 'Participants list page navigation' };
const MANAGEBUTTON__TEXTLABEL = { polish: 'Zarządzanie szansami', english: 'Manage student lives' };
const COLUMN_CHANCES__TEXTLABEL = { polish: 'Szanse', english: 'Chances' };

// === GŁÓWNY KOMPONENT WIDOKU ===
function renderMemberNameLines(member) {
  const nickname = member.nickname?.trim() || '';
  const legalName = member.legalName?.trim() || '';
  const primary = nickname || legalName || member.email || member.name;
  const legalLine = nickname && legalName && nickname !== legalName
    ? `(${legalName})`
    : null;

  return (
    <>
      <span className="members-table__name">{primary}</span>
      {legalLine ? <span className="members-table__nickname">{}</span> : null}
    </>
  );
}

export default function MembersHomeContent() {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const nav = useGroupSubNav('group-members');

  const { showSuccess } = useToast();
  const { livesEnabled, symbol, label } = useGroupLives();
  const {
    groupId,
    members,
    ranks,
    rankNames,
    badges,
    isLoading,
    error,
    refetchWithRankNotice,
    refetch,
    deleteMember,
    updateMemberRank,
    updateMemberCurrency,
    updateMemberTotalEarned,
  } = useGroupMembers();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeModal, setActiveModal] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

const [isManageOpen, setIsManageOpen] = useState(false);

  const openModal = useCallback((type, member) => {
    setActiveModal({ type, member });
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
  }, []);

  const notifyRankPromotion = useCallback((promotedRankName) => {
    if (!promotedRankName) return;
    showSuccess(PARTICIPANT_PROMOTED__TEXTLABEL[LANGUAGE].replace('${rankName}', promotedRankName));
  }, [showSuccess, LANGUAGE]);

  const handleBadgesConfirm = useCallback(async () => {
    const member = activeModal?.member ?? null;
    closeModal();
    const promotedRankName = await refetchWithRankNotice(member);
    notifyRankPromotion(promotedRankName);
  }, [activeModal, closeModal, refetchWithRankNotice, notifyRankPromotion]);

  const handleProgressConfirm = useCallback(async () => {
    const member = activeModal?.member ?? null;
    closeModal();
    const promotedRankName = await refetchWithRankNotice(member);
    notifyRankPromotion(promotedRankName);
  }, [activeModal, closeModal, refetchWithRankNotice, notifyRankPromotion]);

  const handleCurrencyConfirm = useCallback(async ({ delta, setValue }) => {
    if (!activeModal?.member) return;

    const member = activeModal.member;
    const nextCurrency = setValue != null
      ? setValue
      : Math.max(0, member.currency + delta);

    setModalLoading(true);
    const result = await updateMemberCurrency(member, nextCurrency);
    setModalLoading(false);

    if (result.ok) {
      showSuccess(CURRENCY_UPDATED__TEXTLABEL[LANGUAGE]);
      notifyRankPromotion(result.promotedRankName);
      closeModal();
    }
  }, [activeModal, updateMemberCurrency, closeModal, notifyRankPromotion, showSuccess, LANGUAGE]);

  const handleTotalEarnedConfirm = useCallback(async ({ delta, setValue }) => {
    if (!activeModal?.member) return;

    const member = activeModal.member;
    const nextTotal = setValue != null
      ? setValue
      : Math.max(0, member.totalCurrency + delta);

    setModalLoading(true);
    const result = await updateMemberTotalEarned(member, nextTotal);
    setModalLoading(false);

    if (result.ok) {
      showSuccess(TOTAL_CURRENCY_UPDATED__TEXTLABEL[LANGUAGE]);
      notifyRankPromotion(result.promotedRankName);
      closeModal();
    }
  }, [activeModal, updateMemberTotalEarned, closeModal, notifyRankPromotion, showSuccess, LANGUAGE]);

  const handleRankConfirm = useCallback(async (selection) => {
    if (!activeModal?.member) return;

    setModalLoading(true);
    const result = await updateMemberRank(activeModal.member, selection);
    setModalLoading(false);

    if (result.ok) {
      if (result.isAutomatic) {
        showSuccess(AUTO_RANK_ENABLED__TEXTLABEL[LANGUAGE].replace('${rankName}', result.assignedRankName));
      } else {
        showSuccess(RANK_ASSIGNED__TEXTLABEL[LANGUAGE].replace('${rankName}', result.assignedRankName));
      }
      closeModal();
    }
  }, [activeModal, updateMemberRank, closeModal, showSuccess, LANGUAGE]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!activeModal?.member) return;

    setModalLoading(true);
    const result = await deleteMember(activeModal.member);
    setModalLoading(false);

    if (result.ok) {
      showSuccess(PARTICIPANT_REMOVED__TEXTLABEL[LANGUAGE]);
      closeModal();
    }
  }, [activeModal, deleteMember, closeModal, showSuccess, LANGUAGE]);

  const memberColumns = useMemo(() => [
    {
      key: 'position',
      label: COLUMN_POSITION__TEXTLABEL[LANGUAGE],
      sort: 'number',
      width: '108px',
      className: 'members-table__th--position',
      colClassName: 'members-table__col--position',
      cellClassName: 'members-table__cell--position',
      render: (member) => (
        <span className="members-table__position">#{member.position}</span>
      ),
    },
    {
      key: 'nickname',
      label: COLUMN_NICKNAME__TEXTLABEL[LANGUAGE],
      sort: 'text',
      className: 'members-table__th--user',
      colClassName: 'members-table__col--user',
      cellClassName: 'members-table__cell--user',
      render: (member) => (

        <div className="members-table__user">
          <span className="members-table__avatar-wrap">
            <img
              src={member.avatar}
              alt=""
              className={getAvatarImageClassName(member.avatar, 'members-table__avatar-img')}
              loading="lazy"
            />
          </span>
          <div className="members-table__user-main">
            <div className="members-table__user-info">
              {!member.isLecturer && groupId && (member.position || member.accountId) ? (
                <Link
                  className="members-table__profile-link"
                  to={groupStudentProfilePath(groupId, member.position ?? member.accountId)}
                >
                  {renderMemberNameLines(member)}
                </Link>
              ) : (
                renderMemberNameLines(member)
              )}
            </div>
            {!member.isLecturer ? (
              <span className="members-table__mobile-total">
                <CurrencyDisplay amount={member.totalCurrency} size="sm" />

              </span>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      key: 'firstName',
      label: COLUMN_FIRST_NAME__TEXTLABEL[LANGUAGE],
      width: '96px',
      render: (member) => (
        <span className="members-table__cell-text">
          {member.firstName}
        </span>
      ),
    },
    {
      key: 'lastName',
      label: COLUMN_LAST_NAME__TEXTLABEL[LANGUAGE],
      width: '96px',
      render: (member) => (
        <span className="members-table__cell-text">
          {member.lastName}
        </span>
      ),
    },
    {
      key: 'email',
      label: COLUMN_EMAIL__TEXTLABEL[LANGUAGE],
      sort: 'text',
      className: 'members-table__th--email',
      colClassName: 'members-table__col--email',
      cellClassName: 'members-table__cell--email',
      hiddenBelow: 768,
      mobileHidden: true,
      render: (member) => (
        <span className="members-table__cell-text members-table__cell-text--email">
          {member.email || '—'}
        </span>
      ),
    },
    {
      key: 'rank',
      label: COLUMN_RANK__TEXTLABEL[LANGUAGE],
      sort: { type: 'custom', order: rankNames },
      width: '96px',
      className: 'members-table__th--rank',
      colClassName: 'members-table__col--rank',
      cellClassName: 'members-table__cell--rank',
      hiddenBelow: 768,
      mobileHidden: true,
      render: (member) => (
        <span className="members-table__rank-cell">
          <span className="members-table__cell-text">{member.rank}</span>
          {member.autoRankEnabled === false ? (
            <span className="members-table__rank-manual-note">*przyznawana ręcznie</span>

          ) : null}
        </span>
      ),
    },

    {
      key: 'badgesCount',
      label: COLUMN_BADGES__TEXTLABEL[LANGUAGE],
      sort: 'number',
      width: '100px',
      className: 'members-table__th--badges',
      colClassName: 'members-table__col--badges',
      cellClassName: 'members-table__cell--badges',
      hiddenBelow: 768,
      mobileHidden: true,
      render: (member) => (
        <span className="members-table__stat">
          {member.isLecturer ? '—' : member.badgesCount}

        </span>
      ),
    },
    {

      key: 'currency',
      label: COLUMN_CURRENCY__TEXTLABEL[LANGUAGE],
      sort: 'number',
      width: '110px',
      className: 'members-table__th--currency',
      colClassName: 'members-table__col--currency',
      cellClassName: 'members-table__cell--currency',
      hiddenBelow: 480,

      mobileHidden: true,
      render: (member) => (
        member.isLecturer
          ? <span className="members-table__stat">—</span>

          : <CurrencyDisplay amount={member.currency} size="sm" />
      ),
    },
    {

      key: 'totalCurrency',
      label: COLUMN_TOTAL_CURRENCY__TEXTLABEL[LANGUAGE],
      sort: 'number',
      width: '110px',
      className: 'members-table__th--total',
      colClassName: 'members-table__col--total',

      cellClassName: 'members-table__cell--total',
      hiddenBelow: 768,

      mobileHidden: true,
      render: (member) => (
        member.isLecturer
          ? <span className="members-table__stat">—</span>
          : <CurrencyDisplay amount={member.totalCurrency} size="sm" />
      ),
    },
  ], [groupId, rankNames]);

  const chancesColumn = useMemo(() => {
    if (!livesEnabled) {
      return null;
    }
    return [
      {
        key: 'lives',
        label: COLUMN_CHANCES__TEXTLABEL[LANGUAGE],
        sort: 'number',
        width: '100px',
        className: 'members-table__th--lives',
        colClassName: 'members-table__col--lives',
        cellClassName: 'members-table__cell--lives',
        hiddenBelow: 480,
        mobileHidden: true,
        render: (member) => (
          member.isLecturer
            ? <span className="members-table__stat">—</span>
            : <span className="members-table__stat">{symbol} {member.lives}</span>
        ),
      },
    ];
  });

  const rowActions = useMemo(() => ({
    onDelete: (member) => openModal('delete', member),
    deleteLabel: ROW_DELETE_LABEL__TEXTLABEL[LANGUAGE],

    deleteAriaLabel: (member) => `${ROW_DELETE_LABEL__TEXTLABEL[LANGUAGE]} ${member.name}`,
    inlineActions: [
      {
        id: 'badges',

        label: ROW_BADGES_LABEL__TEXTLABEL[LANGUAGE],
        iconFile: SVG_ICONS.nav.profileBadges,
        iconClassName: 'data-table__inline-icon--badge-award',
        iconSize: 40,
        ariaLabel: ROW_BADGES_ARIA__TEXTLABEL[LANGUAGE],
        onSelect: (member) => openModal('badges', member),
      },
      {
        id: 'progress',
        label: ROW_PROGRESS_LABEL__TEXTLABEL[LANGUAGE],
        iconFile: SVG_ICONS.actions.manageProgress,
        ariaLabel: ROW_PROGRESS_ARIA__TEXTLABEL[LANGUAGE],

        onSelect: (member) => openModal('progress', member),
      },
    ],
    menuItems: [
      {
        id: 'rank',
        label: ROW_RANK_LABEL__TEXTLABEL[LANGUAGE],

        description: ROW_RANK_DESC__TEXTLABEL[LANGUAGE],
        onSelect: (member) => openModal('rank', member),
      },
      {

        id: 'currency',
        label: ROW_CURRENCY_LABEL__TEXTLABEL[LANGUAGE],
        description: ROW_CURRENCY_DESC__TEXTLABEL[LANGUAGE],
        onSelect: (member) => openModal('currency', member),

      },
      {
        id: 'totalEarned',
        label: ROW_TOTAL_EARNED_LABEL__TEXTLABEL[LANGUAGE],

        description: ROW_TOTAL_EARNED_DESC__TEXTLABEL[LANGUAGE],
        onSelect: (member) => openModal('totalEarned', member),
      },
      {
        id: 'gift',
        label: ROW_GIFT_LABEL__TEXTLABEL[LANGUAGE],
        description: ROW_GIFT_DESC__TEXTLABEL[LANGUAGE],
        onSelect: (member) => openModal('gift', member),
      },
      {
        id: 'history',
        label: ROW_HISTORY_LABEL__TEXTLABEL[LANGUAGE],
        description: ROW_HISTORY_DESC__TEXTLABEL[LANGUAGE],
        onSelect: (member) => openModal('history', member),
      },
    ],
  }), [openModal, LANGUAGE]);

  const modalMember = activeModal?.member ?? null;

  if (error) {
    return (
      <SectionPageLayout
        className="page-unavailable members-page"
        title={nav.sectionTitle}
        subNavItems={nav.items}
        subNavAriaLabel={nav.ariaLabel}
      >
        <p className="members-page__error" role="alert">{error}</p>

      </SectionPageLayout>
    );
  }

// === RENDEROWANIE WIDOKU ===
  return (
    <SectionPageLayout
      className="page-unavailable members-page"
      title={nav.sectionTitle}
      subNavItems={nav.items}
      subNavAriaLabel={nav.ariaLabel}
      toolbar={(
        <div className="maq-section-page__toolbar-end">
          <div style={{display: "flex", alignItems: "center", gap: "1%"}}>
            {livesEnabled ? (
              <Button
                type="button"
                variant="secondary"

                size="sm"
                onClick={() => setIsManageOpen(true)}
              >
                {MANAGEBUTTON__TEXTLABEL[LANGUAGE]}
              </Button>
            ) : null}
            <SearchBar
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={SEARCH_PLACEHOLDER__TEXTLABEL[LANGUAGE]}
              name="member-search"
              className="members-page__search"
              aria-label={SEARCH_ARIA_LABEL__TEXTLABEL[LANGUAGE]}
            />
          </div>
        </div>
      )}
    >

      {isLoading ? (
        <LoadingSpinner size="lg" />
      ) : members.length === 0 ? (
        <p className="members-page__empty page-unavailable__notice">{EMPTY_MESSAGE__TEXTLABEL[LANGUAGE]}</p>
      ) : (
        <DataTable
          columns={[...memberColumns, ...(chancesColumn || [])]}
          data={members}
          rowKey="id"
          tiebreakerKey="position"
          itemsPerPage={10}
          paginationAriaLabel={PAGINATION_ARIA_LABEL__TEXTLABEL[LANGUAGE]}
          search={{
            external: true,

            value: searchQuery,
            filter: (member, query) => (
              member.name.toLowerCase().includes(query)
              || member.nickname?.toLowerCase().includes(query)
              || member.legalName?.toLowerCase().includes(query)
              || member.email?.toLowerCase().includes(query)
            ),
          }}
          rowActions={rowActions}
          renderRow={MembersTableRow}
          shouldRenderRowActions={(member) => !member.isLecturer}
          getMobileItemClassName={(member) => (
            member.isLecturer ? 'members-table__row--lecturer' : ''
          )}
        />
      )}

      <MemberBadgesModal
        isOpen={activeModal?.type === 'badges'}
        member={modalMember}
        groupId={groupId}
        badges={badges}
        onClose={closeModal}
        onConfirm={handleBadgesConfirm}
      />
      <MemberProgressModal
        isOpen={activeModal?.type === 'progress'}
        member={modalMember}
        groupId={groupId}
        onClose={closeModal}
        onConfirm={handleProgressConfirm}
      />
      <MemberCurrencyModal
        isOpen={activeModal?.type === 'currency'}

        member={modalMember}
        onClose={closeModal}
        onConfirm={handleCurrencyConfirm}
        isLoading={modalLoading}
      />
      <MemberTotalEarnedModal
        isOpen={activeModal?.type === 'totalEarned'}
        member={modalMember}
        onClose={closeModal}
        onConfirm={handleTotalEarnedConfirm}
        isLoading={modalLoading}
      />
      <MemberRankModal
        isOpen={activeModal?.type === 'rank'}
        member={modalMember}
        ranks={ranks}
        onClose={closeModal}
        onConfirm={handleRankConfirm}
        isLoading={modalLoading}
      />
      <MemberGiftItemModal
        isOpen={activeModal?.type === 'gift'}
        member={modalMember}
        groupId={groupId}
        onClose={closeModal}
        onSent={() => showSuccess(GIFT_SENT_SUCCESS__TEXTLABEL[LANGUAGE])}
      />
      <MemberHistoryModal
        isOpen={activeModal?.type === 'history'}
        member={modalMember}
        groupId={groupId}
        onClose={closeModal}
      />
      <MemberDeleteModal
        isOpen={activeModal?.type === 'delete'}
        member={modalMember}
        onClose={closeModal}
        onConfirm={handleDeleteConfirm}
        isLoading={modalLoading}
      />

      {isManageOpen ? (
        <GroupSettingsHealthContentWindow
          popupclose={() => setIsManageOpen(false)}
          updatelives={refetch}
          groupId={groupId}
          liveslabel={label}
          livesicon={symbol}
        />
      ) : null}
    </SectionPageLayout>
  );
}
