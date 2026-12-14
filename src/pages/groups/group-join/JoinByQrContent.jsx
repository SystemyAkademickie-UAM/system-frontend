/**
 * @file JoinByQrContent.jsx
 * @description Dołączanie do grupy po zeskanowaniu kodu QR: `/join/:token` → logowanie → potwierdzenie → zapis do grupy.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { clearPendingJoin, savePendingJoin } from '../../../auth/pendingJoin.js';
import { Button, LoadingSpinner } from '../../../components/ui/index.js';
import { JOIN_TOKEN_PATTERN } from '../../../constants/joinToken.constants.js';
import { useSession } from '../../../context/SessionContext.jsx';
import { useRegistrationComplete } from '../../../hooks/useRegistrationComplete.js';
import { groupMainPath, groupsListPath, loginPath } from '../../../routes/pathRegistry.js';
import { confirmJoin, fetchJoinPreview } from '../../../services/joinByQr.api.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { formatAbsoluteDateTime } from '../group-members-code/qr/joinTokenDisplay.js';
import './JoinByQrContent.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const JOIN_VIEW = {
  loading: 'loading',
  ready: 'ready',
  alreadyMember: 'already_member',
  notFound: 'not_found',
  expired: 'expired',
  revoked: 'revoked',
  exhausted: 'exhausted',
  notStudent: 'not_student',
  wrongOrganization: 'wrong_organization',
  networkError: 'network_error',
  rateLimited: 'rate_limited',
  error: 'error',
};

const LOADING__TEXTLABEL = { polish: 'Sprawdzanie kodu QR...', english: 'Checking the QR code...' };
const JOINING__TEXTLABEL = { polish: 'Dołączanie...', english: 'Joining...' };
const READYTITLE__TEXTLABEL = { polish: 'Dołączyć do grupy?', english: 'Join this group?' };
const GROUP__TEXTLABEL = { polish: 'Grupa', english: 'Group' };
const LECTURER__TEXTLABEL = { polish: 'Osoba prowadząca', english: 'Lecturer' };
const VALIDITY__TEXTLABEL = { polish: 'Kod ważny do', english: 'Code valid until' };
const NOEXPIRY__TEXTLABEL = { polish: 'Kod bez terminu ważności', english: 'Code without an expiry date' };
const JOIN__TEXTLABEL = { polish: 'Dołącz do grupy', english: 'Join group' };
const CANCEL__TEXTLABEL = { polish: 'Anuluj', english: 'Cancel' };
const GOTOGROUP__TEXTLABEL = { polish: 'Przejdź do grupy', english: 'Go to the group' };
const RETRY__TEXTLABEL = { polish: 'Spróbuj ponownie', english: 'Try again' };
const BACK__TEXTLABEL = { polish: 'Wróć do swoich grup', english: 'Back to your groups' };

/** Tytuł i opis każdego stanu końcowego/błędu. */
const VIEW_MESSAGES = {
  [JOIN_VIEW.alreadyMember]: {
    title: { polish: 'Już należysz do tej grupy', english: 'You are already a member of this group' },
    body: {
      polish: 'Nie musisz dołączać ponownie. Kod nie został zużyty.',
      english: 'You do not need to join again. The code was not used up.',
    },
  },
  [JOIN_VIEW.notFound]: {
    title: { polish: 'Nie znaleziono kodu', english: 'Code not found' },
    body: {
      polish: 'Ten kod QR jest nieprawidłowy lub grupa już nie istnieje. Poproś prowadzącego o nowy kod.',
      english: 'This QR code is invalid or the group no longer exists. Ask your lecturer for a new code.',
    },
  },
  [JOIN_VIEW.expired]: {
    title: { polish: 'Kod wygasł', english: 'The code has expired' },
    body: {
      polish: 'Termin ważności tego kodu minął. Poproś prowadzącego o nowy kod.',
      english: 'This code is past its expiry date. Ask your lecturer for a new code.',
    },
  },
  [JOIN_VIEW.revoked]: {
    title: { polish: 'Kod został unieważniony', english: 'The code has been revoked' },
    body: {
      polish: 'Prowadzący unieważnił ten kod. Poproś o nowy kod.',
      english: 'The lecturer revoked this code. Ask for a new one.',
    },
  },
  [JOIN_VIEW.exhausted]: {
    title: { polish: 'Limit użyć kodu został wyczerpany', english: 'The code has no uses left' },
    body: {
      polish: 'Ten kod został już użyty maksymalną liczbę razy. Poproś prowadzącego o nowy kod.',
      english: 'This code has already been used the maximum number of times. Ask your lecturer for a new code.',
    },
  },
  [JOIN_VIEW.notStudent]: {
    title: { polish: 'To konto nie jest kontem studenta', english: 'This account is not a student account' },
    body: {
      polish: 'Do grupy z kodu QR mogą dołączyć wyłącznie studenci. Zaloguj się na konto studenta.',
      english: 'Only students can join a group with a QR code. Sign in with a student account.',
    },
  },
  [JOIN_VIEW.wrongOrganization]: {
    title: { polish: 'Inna organizacja', english: 'Different organization' },
    body: {
      polish: 'Ta grupa należy do innej organizacji niż Twoje konto, więc nie możesz do niej dołączyć.',
      english: 'This group belongs to a different organization than your account, so you cannot join it.',
    },
  },
  [JOIN_VIEW.networkError]: {
    title: { polish: 'Brak połączenia', english: 'Connection problem' },
    body: {
      polish: 'Nie udało się połączyć z serwerem. Sprawdź połączenie i spróbuj ponownie.',
      english: 'Could not reach the server. Check your connection and try again.',
    },
  },
  [JOIN_VIEW.rateLimited]: {
    title: { polish: 'Zbyt wiele prób', english: 'Too many attempts' },
    body: {
      polish: 'Zbyt wiele prób, spróbuj za chwilę',
      english: 'Too many attempts, please try again in a moment',
    },
  },
  [JOIN_VIEW.error]: {
    title: { polish: 'Coś poszło nie tak', english: 'Something went wrong' },
    body: {
      polish: 'Nie udało się przetworzyć kodu QR. Spróbuj ponownie za chwilę.',
      english: 'The QR code could not be processed. Please try again shortly.',
    },
  },
};

const RETRYABLE_VIEWS = new Set([JOIN_VIEW.networkError, JOIN_VIEW.rateLimited, JOIN_VIEW.error]);
const GROUP_LINK_VIEWS = new Set([JOIN_VIEW.alreadyMember]);

/**
 * @param {import('../../../services/joinByQr.api.js').JoinResult} result
 * @returns {string} jedna z wartości `JOIN_VIEW`
 */
function resolveViewFromResult(result) {
  if (result.code === 'ready') {
    return JOIN_VIEW.ready;
  }
  return Object.values(JOIN_VIEW).includes(result.code) ? result.code : JOIN_VIEW.error;
}

// === GŁÓWNY KOMPONENT WIDOKU ===
export default function JoinByQrContent() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const session = useSession();
  const registration = useRegistrationComplete();
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);

  const [view, setView] = useState(JOIN_VIEW.loading);
  const [preview, setPreview] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [isJoining, setIsJoining] = useState(false);
  const [actionError, setActionError] = useState(null);

  const isTokenValid = JOIN_TOKEN_PATTERN.test(token);
  const currentView = isTokenValid ? view : JOIN_VIEW.notFound;

  const redirectToLogin = useCallback(() => {
    savePendingJoin(token);
    navigate(loginPath(), { replace: true });
  }, [navigate, token]);

  useEffect(() => {
    if (!isTokenValid) {
      return undefined;
    }
    if (session.isLoading || (session.isAuthenticated && registration.isChecking)) {
      return undefined;
    }
    if (!session.isAuthenticated || !registration.isComplete) {
      redirectToLogin();
      return undefined;
    }

    let cancelled = false;
    setView(JOIN_VIEW.loading);
    setActionError(null);
    savePendingJoin(token);
    fetchJoinPreview(token).then((result) => {
      if (cancelled) {
        return;
      }
      if (result.code === 'unauthorized') {
        redirectToLogin();
        return;
      }
      clearPendingJoin();
      setPreview(result.ok ? result : null);
      setView(resolveViewFromResult(result));
    });
    return () => {
      cancelled = true;
    };
  }, [
    attempt,
    isTokenValid,
    redirectToLogin,
    registration.isChecking,
    registration.isComplete,
    session.isAuthenticated,
    session.isLoading,
    token,
  ]);

  const handleConfirm = useCallback(async () => {
    setIsJoining(true);
    setActionError(null);
    savePendingJoin(token);
    const result = await confirmJoin(token);
    setIsJoining(false);

    if (result.code === 'unauthorized') {
      redirectToLogin();
      return;
    }
    clearPendingJoin();

    const joinedGroupId = result.groupId ?? result.group?.id ?? preview?.group?.id;
    if (result.code === 'enrolled' && joinedGroupId !== undefined) {
      navigate(groupMainPath(joinedGroupId), { replace: true });
      return;
    }
    if (result.code === 'already_member') {
      setPreview((previous) => ({ ...previous, ...result, group: result.group ?? previous?.group }));
      setView(JOIN_VIEW.alreadyMember);
      return;
    }
    if (result.code === 'network_error' || result.code === 'rate_limited') {
      setActionError(result.code);
      return;
    }
    setView(resolveViewFromResult(result));
  }, [navigate, preview, redirectToLogin, token]);

  const handleRetry = useCallback(() => setAttempt((value) => value + 1), []);
  const handleCancel = useCallback(() => navigate(groupsListPath(), { replace: true }), [navigate]);

  const renderReady = () => {
    const group = preview?.group;
    const expiry = preview?.expiresAt
      ? `${VALIDITY__TEXTLABEL[LANGUAGE]} ${formatAbsoluteDateTime(preview.expiresAt, LANGUAGE)}`
      : NOEXPIRY__TEXTLABEL[LANGUAGE];

    return (
      <>
        <h1 className="join-by-qr__title">{READYTITLE__TEXTLABEL[LANGUAGE]}</h1>
        <dl className="join-by-qr__details">
          <div className="join-by-qr__detail">
            <dt>{GROUP__TEXTLABEL[LANGUAGE]}</dt>
            <dd>{group?.name}</dd>
          </div>
          <div className="join-by-qr__detail">
            <dt>{LECTURER__TEXTLABEL[LANGUAGE]}</dt>
            <dd>{group?.lecturerName}</dd>
          </div>
        </dl>
        <p className="join-by-qr__expiry">{expiry}</p>
        {actionError ? (
          <p className="join-by-qr__message join-by-qr__message--error" role="alert">
            {VIEW_MESSAGES[actionError].body[LANGUAGE]}
          </p>
        ) : null}
        <div className="join-by-qr__actions">
          <Button variant="primary" size="md" onClick={handleConfirm} disabled={isJoining}>
            {isJoining ? JOINING__TEXTLABEL[LANGUAGE] : JOIN__TEXTLABEL[LANGUAGE]}
          </Button>
          <Button variant="text" size="md" onClick={handleCancel} disabled={isJoining}>
            {CANCEL__TEXTLABEL[LANGUAGE]}
          </Button>
        </div>
      </>
    );
  };

  const renderMessage = () => {
    const message = VIEW_MESSAGES[currentView] ?? VIEW_MESSAGES[JOIN_VIEW.error];
    const memberGroupId = preview?.group?.id ?? preview?.groupId;
    return (
      <>
        <h1 className="join-by-qr__title">{message.title[LANGUAGE]}</h1>
        <p className="join-by-qr__message" role="status">{message.body[LANGUAGE]}</p>
        <div className="join-by-qr__actions">
          {GROUP_LINK_VIEWS.has(currentView) && memberGroupId !== undefined ? (
            <Button variant="primary" size="md" onClick={() => navigate(groupMainPath(memberGroupId), { replace: true })}>
              {GOTOGROUP__TEXTLABEL[LANGUAGE]}
            </Button>
          ) : null}
          {RETRYABLE_VIEWS.has(currentView) ? (
            <Button variant="primary" size="md" onClick={handleRetry}>
              {RETRY__TEXTLABEL[LANGUAGE]}
            </Button>
          ) : null}
          <Button variant="text" size="md" onClick={handleCancel}>
            {BACK__TEXTLABEL[LANGUAGE]}
          </Button>
        </div>
      </>
    );
  };

  const renderBody = () => {
    if (currentView === JOIN_VIEW.loading) {
      return <LoadingSpinner size="lg" label={LOADING__TEXTLABEL[LANGUAGE]} />;
    }
    return currentView === JOIN_VIEW.ready ? renderReady() : renderMessage();
  };

  return (
    <section className="join-by-qr" data-join-view={currentView} aria-live="polite">
      <div className="join-by-qr__card">{renderBody()}</div>
    </section>
  );
}
