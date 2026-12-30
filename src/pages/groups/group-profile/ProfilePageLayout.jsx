/**
 * @file ProfilePageLayout.jsx
 * @description Komponent układu strony (layout) dla sekcji ProfilePageLayout.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useEffect, useState } from 'react';
import {getApiBaseUrl} from '../../../constants/api.constants.js';
import {getOrCreateBrowserId} from '../../../auth/browserIdStorage.js';
import { Divider, SubNav, CurrencyDisplay } from '../../../components/ui/index.js';
import {Button, useToast} from '../../../components/ui/index.js';
import { useUserProfile } from '../../../context/UserProfileContext.jsx';
import { useGroupLives } from '../../../context/GroupLivesContext.jsx';
import useGroupSubNav from '../../../navigation/useGroupSubNav.js';
import { formatProfileNumber } from '../../../services/studentProfile.api.js';
import { fetchGroupInventoryHistory, fetchStudentInventoryHistory } from '../../../services/shop.api.js';
import {
  GROUP_INVENTORY_INVALIDATED,
  STUDENT_PROFILE_INVALIDATED,
  subscribeGroupScopedEvent,
} from '../../../services/studentProfileEvents.js';
import { getAvatarImageClassName } from '../../../utils/avatarDisplay.js';
import { ProfileStudentProfileContext } from './ProfileStudentProfileContext.js';
import { useGroupStudentProfile } from './useGroupStudentProfile.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import './ProfilePageLayout.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const LOADING_MESSAGE__TEXTLABEL = {
  polish: 'Ładowanie profilu…',
  english: 'Loading profile…'
};

const EYEBROW_LABEL__TEXTLABEL = {
  polish: 'Profil',
  english: 'Profile'
};

const DEFAULT_STUDENT_NAME__TEXTLABEL = {
  polish: 'Osoba studiująca',
  english: 'Student'
};

const NO_RANK_TEXT__TEXTLABEL = {
  polish: 'Brak rangi',
  english: 'No rank'
};

const STATS_LABELS = {
  currency: { polish: 'Stan konta', english: 'Balance' },
  totalEarned: { polish: 'Łącznie zdobyta waluta', english: 'Total earned' },
  badgesCount: { polish: 'Liczba odznak', english: 'Badges count' },
  purchasedItems: { polish: 'Zakupione przedmioty', english: 'Purchased items' },
  usedItems: { polish: 'Użyte przedmioty', english: 'Used items' },
  lives: { polish: 'Liczba żyć', english: 'Lives' },
  lostLives: { polish: 'Utracone życia', english: 'Lost lives' },
};

const BIOGRAPHYHEADING__TEXTLABEL = {
  polish: 'Opis biograficzny',
  english: 'Biography'
};

const SAVEBIOBUTTON__TEXTLABEL = {
  polish: 'Zapisz opis',
  english: 'Save bio'
};

const DELETEBIOBUTTON__TEXTLABEL = {
  polish: 'Usuń opis',
  english: 'Delete bio'
};

const BIOTOOLONG__TEXTLABEL = {
  polish: 'Opis biograficzny nie został zapisany, ponieważ przekracza 500 znaków.',
  english: 'The bio was not saved because it exceeds 500 characters.'
};

const BIOSAVINGSUCCESS__TEXTLABEL = {
  polish: 'Opis biograficzny został zapisany.',
  english: 'The bio has been saved.'
};

const BIODELETIONSUCCESS__TEXTLABEL = {
  polish: 'Opis biograficzny został usunięty.',
  english: 'The bio has been deleted.'
};

const BIODELETECONFIRMATIONTITLE__TEXTLABEL = {
  polish: 'Potwierdzenie usunięcia opisu',
  english: 'Bio deletion confirmation'
};

const BIODELETECONFIRMATIONTEXT__TEXTLABEL = {
  polish: 'Czy na pewno usunąć opis biograficzny? Tej operacji nie można cofnąć.',
  english: 'Are you sure you want to delete the biography? This operation cannot be undone.'
};

const NOBUTTON__TEXTLABEL = {
  polish: 'Nie',
  english: 'No'
};

const YESBUTTON__TEXTLABEL = {
  polish: 'Tak',
  english: 'Yes'
};

// === GŁÓWNY KOMPONENT WIDOKU ===
function ProfileStatLine({ label, value, isCurrency = false }) {
  return (
    <div className="profile-page-layout__stat-line">
      <span className="profile-page-layout__stat-label">{label}</span>
      {isCurrency ? (
        <CurrencyDisplay amount={value} size="sm" className="profile-page-layout__stat-value" />
      ) : (
        <span className="profile-page-layout__stat-value">{value}</span>
      )}
    </div>
  );
}

export default function ProfilePageLayout({ children }) {
  const profileState = useGroupStudentProfile();
  const { groupId, profile, isLoading, error, refetch, studentId } = profileState;
  const { livesEnabled: groupLivesEnabled } = useGroupLives();
  const navKey = studentId ? 'group-student-profile' : 'group-profile';
  const nav = useGroupSubNav(navKey);
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const {showSuccess, showError} = useToast();

  const [biotext, setBiotext] = useState('');
  const [biodeleteconfirmationopen, setBiodeleteconfirmationopen] = useState(0);

const { profile: userProfile, avatarUrl: userAvatarUrl } = useUserProfile();

  const [historyStats, setHistoryStats] = useState({ purchasedCount: 0, usedCount: 0 });

  const loadHistoryStats = async () => {
    if (!groupId) return;
    if (studentId && !profile?.studentAccountId) return;
    try {
      const targetAccountId = studentId ? profile?.studentAccountId : null;
      const res = targetAccountId
        ? await fetchStudentInventoryHistory(groupId, targetAccountId)
        : await fetchGroupInventoryHistory(groupId);
      if (res.ok && Array.isArray(res.history)) {
        const purchased = res.history.filter((h) => h.type === 'SHOP_PURCHASE').length;
        const used = res.history.filter((h) => h.type === 'ITEM_USED').length;
        setHistoryStats({ purchasedCount: purchased, usedCount: used });
      }
    } catch {
    }
  };

  async function onFetchBio() {

    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      var url = base + '/groups/' + groupId + '/student-profile';

      if (studentId != null) {
        url = url + '?studentAccountId=' + profile.studentAccountId;
      }

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }


      let receiveddata = data;

      if (receiveddata.bio == null) {
        setBiotext('');
      } else {
        setBiotext(receiveddata.bio);
      }

    } catch (error) {


    }
  }

  async function onSaveBio(bio) {

    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/groups/' + groupId + '/student-profile/bio';

      const bodydata = {
        bio: bio
      };

      const response = await fetch(url, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        },
        body: JSON.stringify(bodydata)
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }

      if (response.ok) {
        showSuccess(BIOSAVINGSUCCESS__TEXTLABEL[LANGUAGE]);
      }

      onFetchBio();

    } catch (error) {


    }
  }

  async function onDeleteBio(toast) {

    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/groups/' + groupId + '/student-profile/bio';

      const response = await fetch(url, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }

      if (response.ok && toast == 1) {
        showSuccess(BIODELETIONSUCCESS__TEXTLABEL[LANGUAGE]);
      }

      onFetchBio();

    } catch (error) {


    }
  }

  function onSaveBioClick() {

    if (biotext.length > 500) {
      showError(BIOTOOLONG__TEXTLABEL[LANGUAGE]);
      return;
    }

    onSaveBio(biotext);
  }

  function openBioDeleteConfirmation() {
    setBiodeleteconfirmationopen(1);
  }

  function closeBioDeleteConfirmation() {
    setBiodeleteconfirmationopen(0);
  }

  function confirmBioDelete() {
    setBiodeleteconfirmationopen(0);
    onDeleteBio(1);
  }

  useEffect(() => {
    if (!studentId && userProfile) {
      refetch();
    }
  }, [studentId, userProfile?.nickname, userProfile?.avatarId, refetch, userProfile]);

  useEffect(() => {
    loadHistoryStats();
  }, [groupId, studentId, profile?.studentAccountId]);

  useEffect(() => {
    onFetchBio();
  }, [groupId, studentId, profile?.studentAccountId]);

  useEffect(() => {
    if (!groupId) return undefined;
    const unsubInv = subscribeGroupScopedEvent(GROUP_INVENTORY_INVALIDATED, (evGroupId) => {
      if (evGroupId === String(groupId)) {
        loadHistoryStats();
      }
    });
    const unsubProf = subscribeGroupScopedEvent(STUDENT_PROFILE_INVALIDATED, (evGroupId) => {
      if (evGroupId === String(groupId)) {
        refetch();
        loadHistoryStats();
      }
    });
    return () => {
      unsubInv();
      unsubProf();
    };
  }, [groupId, refetch]);

  const avatarUrl = profile?.avatarUrl ?? userAvatarUrl;
  const displayName = profile?.nickname
    ? `${profile.name || ''} ${profile.surname || ''} (${profile.nickname})`.trim()
    : `${profile?.name || ''} ${profile?.surname || ''}`.trim() || DEFAULT_STUDENT_NAME__TEXTLABEL[LANGUAGE];

  const subNavItems = nav.items.map((item) => {
    if (item.id === 'badges') {
      const count = profile?.badgesCount ?? profile?.earnedBadges?.length ?? 0;
      return { ...item, badge: count };
    }
    return item;
  });

  const purchasedDisplay = profile?.purchasedItemsCount != null
    ? formatProfileNumber(profile.purchasedItemsCount)
    : formatProfileNumber(historyStats.purchasedCount);

  const usedDisplay = profile?.usedItemsCount != null
    ? formatProfileNumber(profile.usedItemsCount)
    : formatProfileNumber(historyStats.usedCount);

  const showLivesStats = profile?.livesEnabled != null
    ? Boolean(profile.livesEnabled)
    : Boolean(groupLivesEnabled);
  const livesDisplay = profile?.lives != null ? formatProfileNumber(profile.lives) : '-';
  const lostLivesDisplay = profile?.lostLivesCount != null ? formatProfileNumber(profile.lostLivesCount) : '-';
  const eyebrowLabel = studentId
    ? (LANGUAGE === 'polish' ? 'Profil' : 'Participant profile')

: EYEBROW_LABEL__TEXTLABEL[LANGUAGE];

  var isowner = 1;

  if (studentId != null) {
    isowner = 0;
  }

// === RENDEROWANIE WIDOKU ===
  return (
    <ProfileStudentProfileContext.Provider value={profileState}>
      <section className="profile-page profile-page-layout" aria-label={nav.sectionTitle}>
        {isLoading ? <p className="profile-page-layout__message">{LOADING_MESSAGE__TEXTLABEL[LANGUAGE]}</p> : null}
        {error ? <p className="profile-page-layout__error" role="alert">{error}</p> : null}

        {profile ? (
          <>
            <div style={{ display: 'flex', flexDirection: 'row', width: '100%', gap: '5%' }}>

              <div style={{ width: '47.5%' }}>
                <header className="profile-page-layout__header">
                  <p className="profile-page-layout__eyebrow">{eyebrowLabel}</p>
                  <h1 className="profile-page-layout__title">{displayName}</h1>
                </header>

                <Divider className="maq-section-page__divider profile-page-layout__head-divider" />

                <div className="profile-page-layout__summary">
                  <div className="profile-page-layout__avatar-column">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt=""
                        className={getAvatarImageClassName(avatarUrl, 'profile-page-layout__avatar')}
                      />
                    ) : (
                      <div className="profile-page-layout__avatar profile-page-layout__avatar--placeholder" />
                    )}
                    <p className="profile-page-layout__rank-caption">{profile.rankName || NO_RANK_TEXT__TEXTLABEL[LANGUAGE]}</p>
                  </div>

                  <Divider orientation="vertical" className="profile-page-layout__summary-divider" />

                  <div className="profile-page-layout__stats-column">
                    <ProfileStatLine
                      label={STATS_LABELS.currency[LANGUAGE]}
                      value={profile.currency ?? 0}
                      isCurrency
                    />
                    <ProfileStatLine
                      label={STATS_LABELS.totalEarned[LANGUAGE]}
                      value={profile.totalEarned ?? 0}
                      isCurrency
                    />
                    <ProfileStatLine
                      label={STATS_LABELS.badgesCount[LANGUAGE]}
                      value={formatProfileNumber(profile.badgesCount ?? profile.earnedBadges?.length ?? 0)}
                    />
                    <ProfileStatLine
                      label={STATS_LABELS.purchasedItems[LANGUAGE]}
                      value={purchasedDisplay}
                    />
                    <ProfileStatLine
                      label={STATS_LABELS.usedItems[LANGUAGE]}
                      value={usedDisplay}
                    />
                    {showLivesStats ? (
                      <>
                        <ProfileStatLine
                          label={STATS_LABELS.lives[LANGUAGE]}
                          value={livesDisplay}
                        />
                        <ProfileStatLine
                          label={STATS_LABELS.lostLives[LANGUAGE]}
                          value={lostLivesDisplay}
                        />
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
              {isowner == 1 ? (
                <div style = {{width: '47.5%', display: 'flex', flexDirection: 'column', gap: '1vh', paddingTop: '1vh', paddingBottom: '1vh', paddingLeft: '1%', paddingRight: '1%'}}>
                  <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: '2%'}}>
                    <div style = {{position: 'relative', color: 'var(--text-primary)', fontSize: '28px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start'}}><span>{BIOGRAPHYHEADING__TEXTLABEL[LANGUAGE]}</span></div>

                  </div>
                  <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: '2.5%'}}>
                    <Button onClick = {onSaveBioClick} style = {{}} variant = "primary">{SAVEBIOBUTTON__TEXTLABEL[LANGUAGE]}</Button>
                    <Button onClick = {openBioDeleteConfirmation} style = {{}} variant = "secondary">{DELETEBIOBUTTON__TEXTLABEL[LANGUAGE]}</Button>
                  </div>
                  <textarea onChange = {(event) => setBiotext(event.target.value)} style = {{backgroundColor: 'var(--bg-elevated)', width: '100%', height: '12vh', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500, alignItems: 'flex-start', justifyContent: 'flex-start', paddingTop: '0.5%', paddingLeft: '1%', borderRadius: '8px', resize: 'none'}} value = {biotext} onFocus = {(event) => (event.target.style.border = '2px solid var(--color-accent)')} onBlur = {(event) => (event.target.style.border = '')}></textarea>
                </div>
              ) : null}
              {isowner == 0 ? (
                <div style = {{width: '47.5%', display: 'flex', flexDirection: 'column', gap: '1vh', paddingTop: '1vh', paddingBottom: '1vh', paddingLeft: '1%', paddingRight: '1%'}}>
                  <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '28px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start'}}><span>{BIOGRAPHYHEADING__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '100%', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500, alignItems: 'flex-start', justifyContent: 'flex-start'}}><span>{biotext}</span></div>
                </div>
              ) : null}
            </div>
            <Divider className="profile-page-layout__section-divider" />

            <div className="profile-page-layout__sub-nav-wrap">
              <SubNav ariaLabel={nav.ariaLabel} items={subNavItems} className="profile-page-layout__sub-nav" />
            </div>

            <div className="profile-page-layout__content">{children}</div>
          </>
        ) : null}
      </section>

      {biodeleteconfirmationopen == 1 ? (
        <div onClick = {closeBioDeleteConfirmation} style = {{width: '100%', height: '100%', position: 'fixed', top: '0%', left: '0%', backgroundColor: 'var(--color-modal-backdrop)', backdropFilter: 'blur(4px)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div onClick = {(event) => event.stopPropagation()} style = {{backgroundColor: 'var(--bg-surface)', width: '50%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', paddingTop: '2vh', paddingBottom: '2vh', paddingLeft: '2vw', paddingRight: '2vw'}}>

            <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '24px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}><span>{BIODELETECONFIRMATIONTITLE__TEXTLABEL[LANGUAGE]}</span></div>

            <div style = {{width: '100%', position: 'relative', color: 'var(--text-secondary)', fontSize: '16px', display: 'flex', fontWeight: 500, alignItems: 'center', justifyContent: 'center', textAlign: 'center', marginTop: '2vh'}}><span>{BIODELETECONFIRMATIONTEXT__TEXTLABEL[LANGUAGE]}</span></div>

            <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: '2.5%', marginTop: '2vh'}}>
              <Button onClick = {closeBioDeleteConfirmation} style = {{}} variant = "secondary">{NOBUTTON__TEXTLABEL[LANGUAGE]}</Button>
              <Button onClick = {confirmBioDelete} style = {{}} variant = "primary">{YESBUTTON__TEXTLABEL[LANGUAGE]}</Button>
            </div>

          </div>
        </div>
      ) : null}
    </ProfileStudentProfileContext.Provider>
  );
}
