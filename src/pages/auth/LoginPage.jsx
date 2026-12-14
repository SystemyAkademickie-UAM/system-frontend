/**
 * @file LoginPage.jsx
 * @description Główny komponent widoku strony dla obszaru LoginPage.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import AuthStepTransition from '../../components/layout/AuthStepTransition.jsx';
import { useToast } from '../../components/ui/Toast/Toast.jsx';
import { getApiBaseUrl } from '../../constants/api.constants.js';
import {
  AUTH_LOGIN_ACCEPT_EULA_PATH,
  AUTH_LOGIN_PROFILE_PATH,
} from '../../constants/authPaths.constants.js';
import {
  fetchRegistrationStatus,
  isRegistrationComplete,
  resolveRegistrationWizardStep,
} from '../../services/registrationStatus.api.js';
import {
  LOGIN_FLOW_STEP_AVATAR,
  LOGIN_FLOW_STEP_EMAIL,
  LOGIN_FLOW_STEP_INSTITUTION,
  LOGIN_FLOW_STEP_ORDER,
  LOGIN_FLOW_STEP_PIONIER,
  LOGIN_FLOW_STEP_REGISTER,
  LOGIN_FLOW_STEP_SETTINGS,
} from '../../constants/loginFlow.constants.js';
import { APP_ROLE } from '../../navigation/shellTemplates.config.js';
import { useSessionOptional } from '../../context/SessionContext.jsx';
import { useUserProfile } from '../../context/UserProfileContext.jsx';
import {
  clearClientAuthState,
  endClientLogout,
} from '../../auth/clientAuthState.js';
import { prefetchAvatarList } from '../../services/avatarListCache.js';
import { isLogoutAvailable, logoutUser } from '../../services/authService.js';
import { updateProfile } from '../../services/profile.api.js';
import { setLeaderShowNickname } from '../../hooks/useLeaderDisplayPreferences.js';
import { applyTheme } from '../../services/themeService.js';
import { invalidateRegistrationStatusCache } from '../../hooks/useRegistrationComplete.js';
import { clearPendingJoin, readPendingJoin } from '../../auth/pendingJoin.js';
import { resolvePostLoginPath } from '../../auth/postLoginPath.js';
import { welcomePath } from '../../routes/pathRegistry.js';
import AuthLogoutConfirmOverlay from './AuthLogoutConfirmOverlay.jsx';
import {
  LoginInstitution,
  LoginEmail,
  LoginPionierId,
  RegisterProfile,
  RegisterAvatar,
  RegisterEula,
  AuthWizardResolvingPanel,
} from './index.js';

let logoutSuccessToastHandled = false;

// === GŁÓWNY KOMPONENT WIDOKU ===
export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showSuccess } = useToast();
  const session = useSessionOptional();
  const { refetchProfile } = useUserProfile();
  const [step, setStep] = useState(LOGIN_FLOW_STEP_PIONIER);
  const [profileData, setProfileData] = useState({ nickname: '', avatarId: 1, showNickname: true });
  const [settingsError, setSettingsError] = useState(null);
  const [profileError, setProfileError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationCheckDone, setRegistrationCheckDone] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [isLogoutBusy, setIsLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState(null);
  const postLogoutLandingRef = useRef(false);

const registrationResolvedRef = useRef(false);

  // Reads (and clears) a QR join waiting for login, so the target is resolved only when we actually navigate.
  const consumePostLoginPath = useCallback(() => {
    const pendingToken = readPendingJoin();
    if (pendingToken) {
      clearPendingJoin();
    }
    return resolvePostLoginPath({ fromPathname: location.state?.from?.pathname, pendingToken });
  }, [location.state]);

  useEffect(() => {
    if (searchParams.get('loggedOut') !== '1') {
      logoutSuccessToastHandled = false;
      return;
    }

    postLogoutLandingRef.current = true;
    clearClientAuthState();
    endClientLogout();
    setSearchParams({}, { replace: true });

    if (!logoutSuccessToastHandled) {
      logoutSuccessToastHandled = true;
      showSuccess('Wylogowano pomyślnie.');
    }

    void session?.refetchSession?.({ force: true });
  }, [searchParams, setSearchParams, showSuccess, session?.refetchSession]);

  useEffect(() => {
    prefetchAvatarList();
  }, []);

  useEffect(() => {
    if (session?.isLoading) {
      return;
    }

    if (postLogoutLandingRef.current) {
      setRegistrationCheckDone(true);
      if (!session?.isAuthenticated) {
        postLogoutLandingRef.current = false;
      }
      return;
    }

    if (!session?.isAuthenticated) {
      registrationResolvedRef.current = false;
      setRegistrationCheckDone(true);
      return;
    }

    if (registrationResolvedRef.current) {
      return;
    }

    let cancelled = false;
    prefetchAvatarList();

    async function resolveRegistrationStep() {
      const baseUrl = getApiBaseUrl();
      if (baseUrl.length === 0) {
        if (!cancelled) {
          setStep(LOGIN_FLOW_STEP_REGISTER);
          setRegistrationCheckDone(true);
          registrationResolvedRef.current = true;
        }
        return;
      }

      try {
        const status = await fetchRegistrationStatus();
        if (!cancelled) {
          if (isRegistrationComplete(status)) {
            navigate(consumePostLoginPath(), { replace: true });
            return;
          }
          setProfileData((prev) => ({
            ...prev,
            nickname: typeof status?.nickname === 'string' ? status.nickname : '',
            avatarId: typeof status?.avatarId === 'number' ? status.avatarId : 1,
          }));
          setStep(resolveRegistrationWizardStep(status));
          setRegistrationCheckDone(true);
          registrationResolvedRef.current = true;
        }
      } catch {
        if (!cancelled) {
          setStep(LOGIN_FLOW_STEP_REGISTER);
          setRegistrationCheckDone(true);
          registrationResolvedRef.current = true;
        }
      }
    }

    void resolveRegistrationStep();

    return () => {
      cancelled = true;
    };
  }, [session?.isAuthenticated, session?.isLoading, navigate, consumePostLoginPath]);

  const handlePionierBack = useCallback(() => {
    navigate(welcomePath());
  }, [navigate]);

  const handlePionierContinue = useCallback(() => {
    setStep(LOGIN_FLOW_STEP_INSTITUTION);
  }, []);

  const handleEmailLogin = useCallback(() => {
    setStep(LOGIN_FLOW_STEP_EMAIL);
  }, []);

  const handleEmailBack = useCallback(() => {
    setStep(LOGIN_FLOW_STEP_PIONIER);
  }, []);

  const handleInstitutionBack = useCallback(() => {
    setStep(LOGIN_FLOW_STEP_PIONIER);
  }, []);

  const handleRegisterBack = useCallback(() => {
    if (session?.isAuthenticated) {
      setLogoutError(null);
      setIsLogoutConfirmOpen(true);
      return;
    }
    setStep(LOGIN_FLOW_STEP_PIONIER);
  }, [session?.isAuthenticated]);

  const handleLogoutCancel = useCallback(() => {
    if (isLogoutBusy) {
      return;
    }
    setIsLogoutConfirmOpen(false);
    setLogoutError(null);
  }, [isLogoutBusy]);

  const resetLoginWizardAfterLogout = useCallback(() => {
    setProfileData({ nickname: '', avatarId: 1, showNickname: true });
    setSettingsError(null);
    setProfileError(null);
    setStep(LOGIN_FLOW_STEP_PIONIER);
    setRegistrationCheckDone(true);
    registrationResolvedRef.current = false;
    setIsLogoutConfirmOpen(false);
  }, []);

  const handleLogoutFailed = useCallback(() => {
    setIsLogoutBusy(false);
    resetLoginWizardAfterLogout();
    void session?.refetchSession?.();
  }, [resetLoginWizardAfterLogout, session]);

  const handleLogoutConfirm = useCallback(() => {
    setLogoutError(null);
    if (!isLogoutAvailable()) {
      setLogoutError('Nie udało się wylogować.');
      return;
    }
    setIsLogoutBusy(true);
    void logoutUser(() => {
      handleLogoutFailed();
    }, { navigate });
  }, [handleLogoutFailed, navigate]);

  const handleNicknameContinue = useCallback(({ nickname, showNickname }) => {
    setProfileError(null);
    setProfileData((prev) => ({
      ...prev,
      nickname,
      showNickname: showNickname !== false,
    }));
    setStep(LOGIN_FLOW_STEP_AVATAR);
  }, []);

  const handleAvatarBack = useCallback(() => {
    setStep(LOGIN_FLOW_STEP_REGISTER);
  }, []);

  const handleAvatarContinue = useCallback(({ avatarId }) => {
    setProfileData((prev) => ({
      ...prev,
      avatarId,
    }));
    setStep(LOGIN_FLOW_STEP_SETTINGS);
  }, []);

  const handleSettingsBack = useCallback(() => {
    setStep(LOGIN_FLOW_STEP_AVATAR);
    setSettingsError(null);
  }, []);

  const handleSettingsAccept = useCallback(async ({ theme }) => {
    setIsSubmitting(true);
    setSettingsError(null);
    const baseUrl = getApiBaseUrl();

    try {
      if (baseUrl.length > 0) {
        const profileResponse = await fetch(`${baseUrl}${AUTH_LOGIN_PROFILE_PATH}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            nickname: profileData.nickname,
            avatarId: profileData.avatarId,
          }),
        });
        if (!profileResponse.ok) {
          throw new Error('Nie udało się zapisać profilu.');
        }

        if (profileData.showNickname !== undefined) {
          setLeaderShowNickname(profileData.showNickname);
          await updateProfile({ showNickname: profileData.showNickname }).catch(() => {});
        }

        const eulaResponse = await fetch(`${baseUrl}${AUTH_LOGIN_ACCEPT_EULA_PATH}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });
        if (!eulaResponse.ok) {
          throw new Error('Nie udało się utworzyć konta.');
        }
      } else {
        if (profileData.showNickname !== undefined) {
          setLeaderShowNickname(profileData.showNickname);
        }
      }

      if (theme) {
        applyTheme(theme);
      }

      await session?.refetchSession?.({ force: true });
      await refetchProfile?.();
      invalidateRegistrationStatusCache();
      navigate(consumePostLoginPath());
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nie udało się utworzyć konta.';
      setSettingsError(message);
    } finally {
      setIsSubmitting(false);
    }
  }, [navigate, consumePostLoginPath, profileData, refetchProfile, session]);

  const stepContent = useMemo(() => {
    if (session?.isLoading) {
      return <AuthWizardResolvingPanel />;
    }

    if (session?.isAuthenticated && !registrationCheckDone) {
      return (
        <RegisterProfile
          isBootstrapping
          onContinue={handleNicknameContinue}
          onBack={handleRegisterBack}
          initialNickname={profileData.nickname}
          initialShowNickname={profileData.showNickname}
          showNicknameToggle={session?.role === APP_ROLE.LECTURER}
          errorMessage={profileError}
        />
      );
    }

    if (step === LOGIN_FLOW_STEP_INSTITUTION) {
      return <LoginInstitution onBack={handleInstitutionBack} />;
    }

    if (step === LOGIN_FLOW_STEP_EMAIL) {
      return <LoginEmail onBack={handleEmailBack} />;
    }

    if (step === LOGIN_FLOW_STEP_SETTINGS) {
      return (
        <RegisterEula
          onAccept={handleSettingsAccept}
          onBack={handleSettingsBack}
          isSubmitting={isSubmitting}
          errorMessage={settingsError}
        />
      );
    }

    if (step === LOGIN_FLOW_STEP_AVATAR) {
      return (
        <RegisterAvatar
          onContinue={handleAvatarContinue}
          onBack={handleAvatarBack}
          initialAvatarId={profileData.avatarId}
        />
      );
    }

    if (step === LOGIN_FLOW_STEP_REGISTER) {
      return (
        <RegisterProfile
          onContinue={handleNicknameContinue}
          onBack={handleRegisterBack}
          initialNickname={profileData.nickname}
          initialShowNickname={profileData.showNickname}
          showNicknameToggle={session?.role === APP_ROLE.LECTURER}
          errorMessage={profileError}
        />
      );
    }

    return (
      <LoginPionierId
        onContinue={handlePionierContinue}
        onEmailLogin={handleEmailLogin}
        onBack={handlePionierBack}
      />
    );
  }, [
    step,
    session?.isAuthenticated,
    session?.role,
    registrationCheckDone,
    handlePionierBack,
    handlePionierContinue,
    handleEmailLogin,
    handleEmailBack,
    handleInstitutionBack,
    handleRegisterBack,
    handleNicknameContinue,
    handleAvatarContinue,
    handleAvatarBack,
    handleSettingsBack,
    handleSettingsAccept,
    isSubmitting,
    settingsError,
    profileData.nickname,
    profileData.showNickname,
    profileData.avatarId,
    profileError,
  ]);

  const transitionKey = session?.isAuthenticated && !registrationCheckDone

? LOGIN_FLOW_STEP_REGISTER
    : step;

// === RENDEROWANIE WIDOKU ===
  return (
    <>
      <AuthStepTransition activeKey={transitionKey} stepOrder={LOGIN_FLOW_STEP_ORDER}>
        {stepContent}
      </AuthStepTransition>

      <AuthLogoutConfirmOverlay
        isOpen={isLogoutConfirmOpen}
        isBusy={isLogoutBusy}
        errorMessage={logoutError}
        onConfirm={handleLogoutConfirm}
        onCancel={handleLogoutCancel}
      />
    </>
  );
}
