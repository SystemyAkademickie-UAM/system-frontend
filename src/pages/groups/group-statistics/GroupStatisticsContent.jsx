/**
 * @file GroupStatisticsContent.jsx
 * @description Strona zagregowanych i anonimowych statystyk grupy dla jej członków.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Button,
  CurrencyDisplay,
  Divider,
  LoadingSpinner,
  TexturedSurface,
} from '../../../components/ui/index.js';
import {
  fetchGroupStatistics,
  GROUP_STATS_MANUAL_REFRESH_COOLDOWN_MS,
  invalidateGroupStatisticsClientCache,
} from '../../../services/groupStatistics.api.js';
import { subscribeGroupContentChanges } from '../../../utils/groupContentInvalidation.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import GroupMainSubpageHeader from '../group-main/shared/GroupMainSubpageHeader.jsx';
import '../group-main/shared/groupMainSubpageHeader.css';
import './GroupStatisticsContent.css';

const AUTO_REFRESH_INTERVAL_MS = 60_000;
const STALE_ON_FOCUS_MS = 60_000;
const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

const LABELS = {
  polish: {
    eyebrow: 'Podsumowanie grupy',
    title: 'Statystyki grupy',
    loading: 'Wczytywanie statystyk grupy…',
    errorFallback: 'Nie udało się pobrać statystyk grupy.',
    retry: 'Spróbuj ponownie',
    refresh: 'Odśwież',
    refreshing: 'Odświeżanie…',
    cooldownPrefix: 'Odczekaj',
    cooldownUnit: 's',
    updatedAt: 'Aktualizacja',
    anonymityNotice:
      'Zagregowane statystyki całej grupy — dane nie ujawniają tożsamości osób studiujących ani indywidualnych rankingów.',
    namedViewNotice:
      'Widok imienny jest włączony — nazwy widzi wyłącznie osoba prowadząca. Osoby studiujące nadal widzą tylko anonimowe statystyki.',
    showNamesLabel: 'Pokaż nazwy osób studiujących',
    hideNamesLabel: 'Ukryj nazwy osób studiujących',
    namedSectionTitle: 'Podgląd imienny (tylko osoba prowadząca)',
    namedColParticipant: 'Osoba studiująca',
    namedColRank: 'Ranga',
    namedColEarned: 'Zdobyta waluta',
    namedColBalance: 'Obecny stan',
    namedColActivities: 'Aktywności',
    namedColBadges: 'Odznaki',
    namedColPurchases: 'Zakupy',
    namedColLives: 'Życia',
    namedEmpty: 'Brak osób studiujących w tej grupie.',
    namedNoRank: 'Brak',
    sectionAria: 'Statystyki grupy',
    // KPI
    kpiStudents: 'Osoby studiujące w grupie',
    kpiActive7d: 'Aktywne w ostatnich 7 dniach',
    kpiCurrencyTotal: 'Suma zdobytej waluty',
    kpiBadgesEarned: 'Zdobyte odznaki',
    kpiBadgesAvailableSuffix: 'dostępnych',
    kpiShopPurchased: 'Zakupione przedmioty',
    kpiActivitiesCompleted: 'Ukończone aktywności',
    kpiCompletionSuffix: 'realizacji',
    // Currency
    currencySection: 'Waluta i ekonomia grupy',
    currencyTotalEarned: 'Łącznie zdobyto',
    currencyInCirculation: 'Aktualnie w obiegu',
    currencyTotalSpent: 'Wydano w grupie',
    currencyAvgEarned: 'Średnia zdobytej waluty',
    currencyMedianEarned: 'Mediana zdobytej waluty',
    currencyAvgBalance: 'Średni obecny stan konta',
    currencyMaxBalance: 'Najwięcej obecnie posiadanej waluty',
    currencyMaxTotalEarned: 'Najwyższa łączna suma zdobytej waluty',
    anonymousMetricNote: '(wartość anonimowa)',
    // Badges
    badgesSection: 'Odznaki',
    badgesTotalEarned: 'Łącznie przyznane',
    badgesUniqueUnlocked: 'Odblokowane typy odznak',
    badgesStudentsWithBadge: 'Osoby z co najmniej 1 odznaką',
    badgesAvgPerStudent: 'Średnio na osobę studiującą',
    badgesMaxSingle: 'Najwięcej odznak u jednej osoby',
    badgesByTierTitle: 'Podział według poziomów rzadkości',
    badgesTopTitle: 'Najczęściej zdobywane odznaki',
    badgesSecretMasked: 'Tajna odznaka',
    badgesEmpty: 'Brak zdobytych odznak w tej grupie.',
    // Shop
    shopSection: 'Sklep i ekwipunek',
    shopPublished: 'Aktywne oferty w sklepie',
    shopPurchased: 'Kupione przedmioty łącznie',
    shopUsed: 'Wykorzystane przedmioty',
    shopHeld: 'Obecnie w ekwipunkach',
    shopCurrencySpent: 'Łączne wydatki w sklepie',
    shopTopTitle: 'Najpopularniejsze przedmioty',
    shopExtraLifeSuffix: 'dodatkowe życie',
    shopPurchasesUnit: 'zakupów',
    shopEmpty: 'Brak zakupionych przedmiotów w sklepie grupy.',
    // Activities
    activitiesSection: 'Aktywności i etapy',
    activitiesStages: 'Widoczne etapy',
    activitiesVisibleCount: 'Widoczne zadania',
    activitiesCompletions: 'Łączne zaliczenia zadań',
    activitiesOverallRate: 'Ogólny postęp grupy',
    activitiesMaxSingle: 'Najwięcej ukończonych zadań (anonimowo)',
    stagesBreakdownTitle: 'Postęp w poszczególnych etapach',
    stagesEmpty: 'Brak widocznych etapów w tej grupie.',
    activitiesUnit: 'zadań',
    completionsUnit: 'zaliczeń',
    // Ranks
    ranksSection: 'Rozkład rang',
    ranksTotal: 'Zdefiniowane rangi',
    ranksAssigned: 'Osoby z przypisaną rangą',
    ranksThreshold: 'Próg',
    ranksEmpty: 'Brak zdefiniowanych rang w tej grupie.',
    membersUnit: 'osób',
    // Lives
    livesSection: 'System żyć',
    livesLabel: 'Nazwa wskaźnika',
    livesAvg: 'Średnia liczba żyć',
    livesFull: 'Osoby z pełną pulą żyć',
    livesZero: 'Osoby bez żyć',
    livesPurchased: 'Dokupione dodatkowe życia',
    // Engagement
    engagementSection: 'Aktywność i wpisy',
    active7d: 'Aktywne osoby (7 dni)',
    active30d: 'Aktywne osoby (30 dni)',
    postsPublished: 'Opublikowane wpisy',
    ofWord: 'z',
  },
  english: {
    eyebrow: 'Group Summary',
    title: 'Group Statistics',
    loading: 'Loading group statistics…',
    errorFallback: 'Failed to load group statistics.',
    retry: 'Retry',
    refresh: 'Refresh',
    refreshing: 'Refreshing…',
    cooldownPrefix: 'Wait',
    cooldownUnit: 's',
    updatedAt: 'Updated',
    anonymityNotice:
      'Aggregated statistics for the entire group — data never reveals student identities or individual leaderboards.',
    namedViewNotice:
      'Named view is enabled — names are visible only to the instructor. Students still see anonymous statistics only.',
    showNamesLabel: 'Show student names',
    hideNamesLabel: 'Hide student names',
    namedSectionTitle: 'Named breakdown (instructor only)',
    namedColParticipant: 'Student',
    namedColRank: 'Rank',
    namedColEarned: 'Total earned',
    namedColBalance: 'Current balance',
    namedColActivities: 'Activities',
    namedColBadges: 'Badges',
    namedColPurchases: 'Purchases',
    namedColLives: 'Lives',
    namedEmpty: 'No students enrolled in this group.',
    namedNoRank: 'None',
    sectionAria: 'Group Statistics',
    // KPI
    kpiStudents: 'Enrolled students',
    kpiActive7d: 'Active in last 7 days',
    kpiCurrencyTotal: 'Total currency earned',
    kpiBadgesEarned: 'Earned badges',
    kpiBadgesAvailableSuffix: 'available',
    kpiShopPurchased: 'Items purchased',
    kpiActivitiesCompleted: 'Completed activities',
    kpiCompletionSuffix: 'completion',
    // Currency
    currencySection: 'Currency & Economy',
    currencyTotalEarned: 'Total earned',
    currencyInCirculation: 'Currently in circulation',
    currencyTotalSpent: 'Total spent',
    currencyAvgEarned: 'Average earned',
    currencyMedianEarned: 'Median earned',
    currencyAvgBalance: 'Average current balance',
    currencyMaxBalance: 'Highest current balance held',
    currencyMaxTotalEarned: 'Highest total currency earned',
    anonymousMetricNote: '(anonymous metric)',
    // Badges
    badgesSection: 'Badges',
    badgesTotalEarned: 'Total awarded',
    badgesUniqueUnlocked: 'Distinct badges earned',
    badgesStudentsWithBadge: 'Students with at least 1 badge',
    badgesAvgPerStudent: 'Average per student',
    badgesMaxSingle: 'Most badges held by one student',
    badgesByTierTitle: 'Breakdown by tier',
    badgesTopTitle: 'Most frequently earned badges',
    badgesSecretMasked: 'Secret badge',
    badgesEmpty: 'No badges have been earned in this group yet.',
    // Shop
    shopSection: 'Shop & Inventory',
    shopPublished: 'Published shop items',
    shopPurchased: 'Total items purchased',
    shopUsed: 'Items consumed',
    shopHeld: 'Currently held in inventories',
    shopCurrencySpent: 'Total currency spent in shop',
    shopTopTitle: 'Most popular shop items',
    shopExtraLifeSuffix: 'extra life',
    shopPurchasesUnit: 'purchases',
    shopEmpty: 'No items have been purchased in this group yet.',
    // Activities
    activitiesSection: 'Activities & Stages',
    activitiesStages: 'Visible stages',
    activitiesVisibleCount: 'Visible activities',
    activitiesCompletions: 'Total completions',
    activitiesOverallRate: 'Overall group completion',
    activitiesMaxSingle: 'Most completed activities (anonymous)',
    stagesBreakdownTitle: 'Progress by stage',
    stagesEmpty: 'No visible stages in this group yet.',
    activitiesUnit: 'activities',
    completionsUnit: 'completions',
    // Ranks
    ranksSection: 'Rank Distribution',
    ranksTotal: 'Configured ranks',
    ranksAssigned: 'Students with assigned rank',
    ranksThreshold: 'Threshold',
    ranksEmpty: 'No ranks configured in this group yet.',
    membersUnit: 'students',
    // Lives
    livesSection: 'Lives System',
    livesLabel: 'Metric label',
    livesAvg: 'Average lives',
    livesFull: 'Students at max lives',
    livesZero: 'Students at zero lives',
    livesPurchased: 'Extra lives purchased',
    // Engagement
    engagementSection: 'Engagement & Posts',
    active7d: 'Active members (7 days)',
    active30d: 'Active members (30 days)',
    postsPublished: 'Published posts',
    ofWord: 'of',
  },
};

function sanitizeTierColor(rawColor) {
  if (typeof rawColor === 'string' && HEX_COLOR_PATTERN.test(rawColor.trim())) {
    return rawColor.trim();
  }
  return null;
}

function clampPercent(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.min(100, Math.max(0, numeric));
}

function MetricRow({ label, value, hint = null }) {
  return (
    <div className="group-stats__metric-row">
      <dt className="group-stats__metric-label">
        <span>{label}</span>
        {hint ? <span className="group-stats__metric-hint">{hint}</span> : null}
      </dt>
      <dd className="group-stats__metric-value">{value}</dd>
    </div>
  );
}

export default function GroupStatisticsContent() {
  const { groupId } = useParams();
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const t = LABELS[LANGUAGE] ?? LABELS.polish;
  const locale = LANGUAGE === 'polish' ? 'pl-PL' : 'en-US';
  const numberFmt = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }), [locale]);

  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [showStudentNames, setShowStudentNames] = useState(() => {
    if (typeof window === 'undefined' || !groupId) {
      return false;
    }
    try {
      return window.localStorage.getItem(`maq_stats_show_names_${groupId}`) === '1';
    } catch {
      return false;
    }
  });

  const lastLoadedAtRef = useRef(0);
  const statsRef = useRef(null);
  statsRef.current = stats;

  const loadStats = useCallback(
    async ({ forceRefresh = false, silent = false, includeNamesOverride } = {}) => {
      if (!groupId) {
        setErrorMessage(t.errorFallback);
        setIsLoading(false);
        return;
      }

      if (!silent) {
        if (statsRef.current) {
          setIsRefreshing(true);
        } else {
          setIsLoading(true);
        }
      }
      setErrorMessage('');

      const wantsNames =
        includeNamesOverride !== undefined ? includeNamesOverride : showStudentNames;
      const result = await fetchGroupStatistics(
        groupId,
        wantsNames ? { forceRefresh, includeNames: true } : { forceRefresh },
      );
      if (result.ok && result.stats) {
        setStats(result.stats);
        lastLoadedAtRef.current = Date.now();
      } else if (!silent || !statsRef.current) {
        setErrorMessage(result.error || t.errorFallback);
      }

      setIsLoading(false);
      setIsRefreshing(false);
    },
    [groupId, showStudentNames, t.errorFallback],
  );

  const handleToggleStudentNames = useCallback(() => {
    setShowStudentNames((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined' && groupId) {
        try {
          window.localStorage.setItem(`maq_stats_show_names_${groupId}`, next ? '1' : '0');
        } catch {
          // Ignore storage quota / privacy mode errors
        }
      }
      return next;
    });
  }, [groupId]);

  useEffect(() => {
    setStats(null);
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (!groupId) {
      return undefined;
    }

    return subscribeGroupContentChanges(
      groupId,
      ['all', 'ranks', 'badges', 'stages', 'activities'],
      () => {
        invalidateGroupStatisticsClientCache(groupId);
        loadStats({ silent: true });
      },
    );
  }, [groupId, loadStats]);

  useEffect(() => {
    if (!groupId) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        loadStats({ silent: true });
      }
    }, AUTO_REFRESH_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const ageMs = Date.now() - lastLoadedAtRef.current;
        if (ageMs >= STALE_ON_FOCUS_MS) {
          loadStats({ silent: true });
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [groupId, loadStats]);

  useEffect(() => {
    if (cooldownSeconds <= 0) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  const handleManualRefresh = () => {
    if (cooldownSeconds > 0 || isRefreshing || isLoading) {
      return;
    }
    setCooldownSeconds(Math.ceil(GROUP_STATS_MANUAL_REFRESH_COOLDOWN_MS / 1000));
    loadStats({ forceRefresh: true });
  };

  const formattedUpdatedTime = useMemo(() => {
    if (!stats?.generatedAt) {
      return null;
    }
    const parsed = new Date(stats.generatedAt);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }
    return parsed.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [stats?.generatedAt, locale]);

  if (isLoading && !stats) {
    return (
      <section className="group-stats" aria-label={t.sectionAria}>
        <GroupMainSubpageHeader eyebrow={t.eyebrow} title={t.title} />
        <div className="group-stats__state-box" role="status">
          <LoadingSpinner size="md" />
          <p className="group-stats__state-text">{t.loading}</p>
        </div>
      </section>
    );
  }

  if (errorMessage && !stats) {
    return (
      <section className="group-stats" aria-label={t.sectionAria}>
        <GroupMainSubpageHeader eyebrow={t.eyebrow} title={t.title} />
        <div className="group-stats__error-box" role="alert">
          <p className="group-stats__error-text">{errorMessage}</p>
          <Button type="button" variant="secondary" size="md" onClick={() => loadStats({ forceRefresh: true })}>
            {t.retry}
          </Button>
        </div>
      </section>
    );
  }

  const members = stats?.members ?? {
    enrolledStudents: 0,
    activeLast7Days: 0,
    activeLast30Days: 0,
    postsPublished: 0,
  };
  const currency = stats?.currency ?? {
    totalEarned: 0,
    totalCurrentBalance: 0,
    totalSpent: 0,
    averageEarned: 0,
    averageBalance: 0,
    medianEarned: 0,
    maxCurrentBalance: 0,
    maxTotalEarned: 0,
  };
  const currencyMeta = stats?.currencyMeta ?? { name: null, emoji: null };
  const badges = stats?.badges ?? {
    totalAvailable: 0,
    totalEarned: 0,
    uniqueBadgesEarned: 0,
    studentsWithBadge: 0,
    averagePerStudent: 0,
    maxEarnedBySingleStudent: 0,
    byTier: [],
    mostPopular: [],
  };
  const shop = stats?.shop ?? {
    publishedItems: 0,
    totalPurchased: 0,
    totalUsed: 0,
    currentlyHeldInInventories: 0,
    totalCurrencySpent: 0,
    mostPopularItems: [],
  };
  const activities = stats?.activities ?? {
    totalStages: 0,
    totalActivities: 0,
    totalCompletions: 0,
    averageCompletionRatePercent: 0,
    maxCompletedBySingleStudent: 0,
    stageBreakdown: [],
  };
  const ranks = stats?.ranks ?? {
    totalRanks: 0,
    assignedStudents: 0,
    distribution: [],
  };
  const lives = stats?.lives ?? {
    enabled: false,
    label: null,
    maxLives: null,
    startingLives: null,
    averageLives: 0,
    studentsWithFullLives: 0,
    studentsWithZeroLives: 0,
    extraLivesPurchased: 0,
  };

  const currencySymbolOverride = currencyMeta.emoji || undefined;

  const refreshLabel = isRefreshing
    ? t.refreshing
    : cooldownSeconds > 0
      ? `${t.cooldownPrefix} ${cooldownSeconds}${t.cooldownUnit}`
      : t.refresh;

  const canViewStudentNames = Boolean(stats?.canViewStudentNames);
  const namedStudents = Array.isArray(stats?.students) ? stats.students : [];
  const isNamedViewActive = canViewStudentNames && Boolean(stats?.studentNamesIncluded);

  const actionsNode = (
    <div className="group-stats__header-actions">
      {canViewStudentNames ? (
        <Button
          type="button"
          variant={showStudentNames ? 'primary' : 'secondary'}
          size="md"
          onClick={handleToggleStudentNames}
          disabled={isRefreshing}
          aria-pressed={showStudentNames}
        >
          {showStudentNames ? t.hideNamesLabel : t.showNamesLabel}
        </Button>
      ) : null}
      {formattedUpdatedTime ? (
        <span className="group-stats__updated-at" role="status">
          {t.updatedAt}: {formattedUpdatedTime}
        </span>
      ) : null}
      <Button
        type="button"
        variant="secondary"
        size="md"
        onClick={handleManualRefresh}
        disabled={isRefreshing || cooldownSeconds > 0}
      >
        {refreshLabel}
      </Button>
    </div>
  );

  return (
    <section className="group-stats" aria-label={t.sectionAria}>
      <GroupMainSubpageHeader eyebrow={t.eyebrow} title={t.title} actions={actionsNode} />

      <div className="group-stats__notice-banner" role="note">
        <p className="group-stats__notice-text">
          {isNamedViewActive ? t.namedViewNotice : t.anonymityNotice}
        </p>
      </div>

      {isNamedViewActive ? (
        <TexturedSurface className="group-stats__surface">
          <section className="group-stats__card" aria-label={t.namedSectionTitle}>
            <h2 className="group-stats__card-title">{t.namedSectionTitle}</h2>
            <Divider className="group-stats__divider" />
            {namedStudents.length === 0 ? (
              <p className="group-stats__empty-text">{t.namedEmpty}</p>
            ) : (
              <div className="group-stats__table-wrap">
                <table className="group-stats__named-table">
                  <thead>
                    <tr>
                      <th>{t.namedColParticipant}</th>
                      <th>{t.namedColRank}</th>
                      <th>{t.namedColEarned}</th>
                      <th>{t.namedColBalance}</th>
                      <th>{t.namedColActivities}</th>
                      <th>{t.namedColBadges}</th>
                      <th>{t.namedColPurchases}</th>
                      {lives.enabled ? <th>{lives.label || t.namedColLives}</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {namedStudents.map((student) => {
                      const fullName = [student.name, student.surname].filter(Boolean).join(' ').trim();
                      const displayLabel = fullName && student.nickname
                        ? `${fullName} (${student.nickname})`
                        : fullName || student.nickname || `#${student.accountId}`;
                      return (
                        <tr key={student.accountId}>
                          <td>{displayLabel}</td>
                          <td>{student.rankName || t.namedNoRank}</td>
                          <td>
                            <CurrencyDisplay
                              amount={numberFmt.format(student.totalEarned)}
                              symbol={currencySymbolOverride}
                              size="sm"
                            />
                          </td>
                          <td>
                            <CurrencyDisplay
                              amount={numberFmt.format(student.currentBalance)}
                              symbol={currencySymbolOverride}
                              size="sm"
                            />
                          </td>
                          <td>{numberFmt.format(student.completedActivities)}</td>
                          <td>{numberFmt.format(student.earnedBadges)}</td>
                          <td>{numberFmt.format(student.purchasesCount)}</td>
                          {lives.enabled ? (
                            <td>{student.lives != null ? numberFmt.format(student.lives) : '—'}</td>
                          ) : null}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </TexturedSurface>
      ) : null}

      {errorMessage ? (
        <div className="group-stats__error-box" role="alert">
          <p className="group-stats__error-text">{errorMessage}</p>
        </div>
      ) : null}

      <div className="group-stats__kpi-grid">
        <article className="group-stats__kpi-card">
          <span className="group-stats__kpi-label">{t.kpiStudents}</span>
          <strong className="group-stats__kpi-value">{numberFmt.format(members.enrolledStudents)}</strong>
          <span className="group-stats__kpi-meta">
            {t.kpiActive7d}: {numberFmt.format(members.activeLast7Days)}
          </span>
        </article>

        <article className="group-stats__kpi-card">
          <span className="group-stats__kpi-label">{t.kpiCurrencyTotal}</span>
          <strong className="group-stats__kpi-value">
            <CurrencyDisplay
              amount={numberFmt.format(currency.totalEarned)}
              symbol={currencySymbolOverride}
              size="lg"
            />
          </strong>
          {currencyMeta.name ? (
            <span className="group-stats__kpi-meta">{currencyMeta.name}</span>
          ) : null}
        </article>

        <article className="group-stats__kpi-card">
          <span className="group-stats__kpi-label">{t.kpiBadgesEarned}</span>
          <strong className="group-stats__kpi-value">{numberFmt.format(badges.totalEarned)}</strong>
          <span className="group-stats__kpi-meta">
            {numberFmt.format(badges.uniqueBadgesEarned)} {t.ofWord} {numberFmt.format(badges.totalAvailable)}{' '}
            {t.kpiBadgesAvailableSuffix}
          </span>
        </article>

        <article className="group-stats__kpi-card">
          <span className="group-stats__kpi-label">{t.kpiShopPurchased}</span>
          <strong className="group-stats__kpi-value">{numberFmt.format(shop.totalPurchased)}</strong>
          <span className="group-stats__kpi-meta">
            {t.shopHeld}: {numberFmt.format(shop.currentlyHeldInInventories)}
          </span>
        </article>

        <article className="group-stats__kpi-card">
          <span className="group-stats__kpi-label">{t.kpiActivitiesCompleted}</span>
          <strong className="group-stats__kpi-value">{numberFmt.format(activities.totalCompletions)}</strong>
          <span className="group-stats__kpi-meta">
            {numberFmt.format(activities.averageCompletionRatePercent)}% {t.kpiCompletionSuffix}
          </span>
        </article>
      </div>

      <div className="group-stats__sections-grid">
        {/* Currency & Economy */}
        <TexturedSurface className="group-stats__surface">
          <section className="group-stats__card" aria-label={t.currencySection}>
            <h2 className="group-stats__card-title">{t.currencySection}</h2>
            <Divider className="group-stats__divider" />
            <dl className="group-stats__metric-list">
              <MetricRow
                label={t.currencyTotalEarned}
                value={
                  <CurrencyDisplay
                    amount={numberFmt.format(currency.totalEarned)}
                    symbol={currencySymbolOverride}
                    size="md"
                  />
                }
              />
              <MetricRow
                label={t.currencyInCirculation}
                value={
                  <CurrencyDisplay
                    amount={numberFmt.format(currency.totalCurrentBalance)}
                    symbol={currencySymbolOverride}
                    size="md"
                  />
                }
              />
              <MetricRow
                label={t.currencyTotalSpent}
                value={
                  <CurrencyDisplay
                    amount={numberFmt.format(currency.totalSpent)}
                    symbol={currencySymbolOverride}
                    size="md"
                  />
                }
              />
              <MetricRow
                label={t.currencyAvgEarned}
                value={
                  <CurrencyDisplay
                    amount={numberFmt.format(currency.averageEarned)}
                    symbol={currencySymbolOverride}
                    size="md"
                  />
                }
              />
              <MetricRow
                label={t.currencyMedianEarned}
                value={
                  <CurrencyDisplay
                    amount={numberFmt.format(currency.medianEarned)}
                    symbol={currencySymbolOverride}
                    size="md"
                  />
                }
              />
              <MetricRow
                label={t.currencyAvgBalance}
                value={
                  <CurrencyDisplay
                    amount={numberFmt.format(currency.averageBalance)}
                    symbol={currencySymbolOverride}
                    size="md"
                  />
                }
              />
              <MetricRow
                label={t.currencyMaxBalance}
                hint={t.anonymousMetricNote}
                value={
                  <CurrencyDisplay
                    amount={numberFmt.format(currency.maxCurrentBalance)}
                    symbol={currencySymbolOverride}
                    size="md"
                  />
                }
              />
              <MetricRow
                label={t.currencyMaxTotalEarned}
                hint={t.anonymousMetricNote}
                value={
                  <CurrencyDisplay
                    amount={numberFmt.format(currency.maxTotalEarned)}
                    symbol={currencySymbolOverride}
                    size="md"
                  />
                }
              />
            </dl>
          </section>
        </TexturedSurface>

        {/* Badges */}
        <TexturedSurface className="group-stats__surface">
          <section className="group-stats__card" aria-label={t.badgesSection}>
            <h2 className="group-stats__card-title">{t.badgesSection}</h2>
            <Divider className="group-stats__divider" />
            <dl className="group-stats__metric-list">
              <MetricRow label={t.badgesTotalEarned} value={numberFmt.format(badges.totalEarned)} />
              <MetricRow
                label={t.badgesUniqueUnlocked}
                value={`${numberFmt.format(badges.uniqueBadgesEarned)} / ${numberFmt.format(badges.totalAvailable)}`}
              />
              <MetricRow
                label={t.badgesStudentsWithBadge}
                value={numberFmt.format(badges.studentsWithBadge)}
              />
              <MetricRow
                label={t.badgesAvgPerStudent}
                value={numberFmt.format(badges.averagePerStudent)}
              />
              <MetricRow
                label={t.badgesMaxSingle}
                hint={t.anonymousMetricNote}
                value={numberFmt.format(badges.maxEarnedBySingleStudent)}
              />
            </dl>

            {badges.byTier.length > 0 ? (
              <div className="group-stats__subsection">
                <h3 className="group-stats__subsection-title">{t.badgesByTierTitle}</h3>
                <ul className="group-stats__bar-list">
                  {badges.byTier.map((tier) => {
                    const dotColor = sanitizeTierColor(tier.color);
                    const tierMax = Math.max(1, tier.availableCount * Math.max(1, members.enrolledStudents));
                    const tierPercent = clampPercent((tier.earnedCount / tierMax) * 100);
                    return (
                      <li key={tier.tierId} className="group-stats__bar-item">
                        <div className="group-stats__bar-header">
                          <span className="group-stats__tier-name">
                            <span
                              className="group-stats__tier-dot"
                              style={dotColor ? { '--group-stats-tier-color': dotColor } : undefined}
                              aria-hidden="true"
                            />
                            {tier.tierName}
                          </span>
                          <span className="group-stats__bar-count">
                            {numberFmt.format(tier.earnedCount)} ({numberFmt.format(tier.availableCount)}{' '}
                            {t.kpiBadgesAvailableSuffix})
                          </span>
                        </div>
                        <progress
                          className="group-stats__progress"
                          value={tierPercent}
                          max={100}
                          aria-label={tier.tierName}
                        />
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            <div className="group-stats__subsection">
              <h3 className="group-stats__subsection-title">{t.badgesTopTitle}</h3>
              {badges.mostPopular.length === 0 ? (
                <p className="group-stats__empty-text">{t.badgesEmpty}</p>
              ) : (
                <ul className="group-stats__ranked-list">
                  {badges.mostPopular.map((badge) => {
                    const displayName =
                      badge.isSecret || !badge.name ? t.badgesSecretMasked : badge.name;
                    return (
                      <li key={badge.badgeId} className="group-stats__ranked-item">
                        <span className="group-stats__ranked-name">{displayName}</span>
                        <span className="group-stats__ranked-meta">
                          {numberFmt.format(badge.earnedCount)} ({numberFmt.format(badge.sharePercent)}%)
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </TexturedSurface>

        {/* Shop & Inventory */}
        <TexturedSurface className="group-stats__surface">
          <section className="group-stats__card" aria-label={t.shopSection}>
            <h2 className="group-stats__card-title">{t.shopSection}</h2>
            <Divider className="group-stats__divider" />
            <dl className="group-stats__metric-list">
              <MetricRow label={t.shopPublished} value={numberFmt.format(shop.publishedItems)} />
              <MetricRow label={t.shopPurchased} value={numberFmt.format(shop.totalPurchased)} />
              <MetricRow label={t.shopUsed} value={numberFmt.format(shop.totalUsed)} />
              <MetricRow
                label={t.shopHeld}
                value={numberFmt.format(shop.currentlyHeldInInventories)}
              />
              <MetricRow
                label={t.shopCurrencySpent}
                value={
                  <CurrencyDisplay
                    amount={numberFmt.format(shop.totalCurrencySpent)}
                    symbol={currencySymbolOverride}
                    size="md"
                  />
                }
              />
            </dl>

            <div className="group-stats__subsection">
              <h3 className="group-stats__subsection-title">{t.shopTopTitle}</h3>
              {shop.mostPopularItems.length === 0 ? (
                <p className="group-stats__empty-text">{t.shopEmpty}</p>
              ) : (
                <ul className="group-stats__ranked-list">
                  {shop.mostPopularItems.map((item) => (
                    <li key={item.itemId} className="group-stats__ranked-item">
                      <span className="group-stats__ranked-name">
                        {item.name}
                        {item.isExtraLife ? ` (${t.shopExtraLifeSuffix})` : ''}
                      </span>
                      <span className="group-stats__ranked-meta">
                        {numberFmt.format(item.purchaseCount)} {t.shopPurchasesUnit}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </TexturedSurface>

        {/* Activities & Stages */}
        <TexturedSurface className="group-stats__surface">
          <section className="group-stats__card" aria-label={t.activitiesSection}>
            <h2 className="group-stats__card-title">{t.activitiesSection}</h2>
            <Divider className="group-stats__divider" />
            <dl className="group-stats__metric-list">
              <MetricRow
                label={t.activitiesStages}
                value={numberFmt.format(activities.totalStages)}
              />
              <MetricRow
                label={t.activitiesVisibleCount}
                value={numberFmt.format(activities.totalActivities)}
              />
              <MetricRow
                label={t.activitiesCompletions}
                value={numberFmt.format(activities.totalCompletions)}
              />
              <MetricRow
                label={t.activitiesMaxSingle}
                hint={t.anonymousMetricNote}
                value={numberFmt.format(activities.maxCompletedBySingleStudent)}
              />
            </dl>

            <div className="group-stats__progress-summary">
              <div className="group-stats__bar-header">
                <span className="group-stats__metric-label">{t.activitiesOverallRate}</span>
                <strong className="group-stats__bar-count">
                  {numberFmt.format(activities.averageCompletionRatePercent)}%
                </strong>
              </div>
              <progress
                className="group-stats__progress"
                value={clampPercent(activities.averageCompletionRatePercent)}
                max={100}
                aria-label={t.activitiesOverallRate}
              />
            </div>

            <div className="group-stats__subsection">
              <h3 className="group-stats__subsection-title">{t.stagesBreakdownTitle}</h3>
              {activities.stageBreakdown.length === 0 ? (
                <p className="group-stats__empty-text">{t.stagesEmpty}</p>
              ) : (
                <ul className="group-stats__bar-list">
                  {activities.stageBreakdown.map((stage) => (
                    <li key={stage.stageId} className="group-stats__bar-item">
                      <div className="group-stats__bar-header">
                        <span className="group-stats__ranked-name">{stage.name}</span>
                        <span className="group-stats__bar-count">
                          {numberFmt.format(stage.completionRatePercent)}% ({numberFmt.format(stage.completionsCount)}{' '}
                          {t.completionsUnit} / {numberFmt.format(stage.activitiesCount)} {t.activitiesUnit})
                        </span>
                      </div>
                      <progress
                        className="group-stats__progress"
                        value={clampPercent(stage.completionRatePercent)}
                        max={100}
                        aria-label={stage.name}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </TexturedSurface>

        {/* Ranks Distribution */}
        <TexturedSurface className="group-stats__surface">
          <section className="group-stats__card" aria-label={t.ranksSection}>
            <h2 className="group-stats__card-title">{t.ranksSection}</h2>
            <Divider className="group-stats__divider" />
            <dl className="group-stats__metric-list">
              <MetricRow label={t.ranksTotal} value={numberFmt.format(ranks.totalRanks)} />
              <MetricRow
                label={t.ranksAssigned}
                value={`${numberFmt.format(ranks.assignedStudents)} / ${numberFmt.format(members.enrolledStudents)}`}
              />
            </dl>

            {ranks.distribution.length === 0 ? (
              <p className="group-stats__empty-text">{t.ranksEmpty}</p>
            ) : (
              <ul className="group-stats__bar-list">
                {ranks.distribution.map((rank) => (
                  <li key={rank.rankId} className="group-stats__bar-item">
                    <div className="group-stats__bar-header">
                      <span className="group-stats__ranked-name">
                        {rank.name} ({t.ranksThreshold}: {numberFmt.format(rank.requiredPoints)})
                      </span>
                      <span className="group-stats__bar-count">
                        {numberFmt.format(rank.studentsCount)} {t.membersUnit} (
                        {numberFmt.format(rank.sharePercent)}%)
                      </span>
                    </div>
                    <progress
                      className="group-stats__progress"
                      value={clampPercent(rank.sharePercent)}
                      max={100}
                      aria-label={rank.name}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </TexturedSurface>

        {/* Engagement & Conditional Lives */}
        <TexturedSurface className="group-stats__surface">
          <section className="group-stats__card" aria-label={t.engagementSection}>
            <h2 className="group-stats__card-title">{t.engagementSection}</h2>
            <Divider className="group-stats__divider" />
            <dl className="group-stats__metric-list">
              <MetricRow label={t.active7d} value={numberFmt.format(members.activeLast7Days)} />
              <MetricRow label={t.active30d} value={numberFmt.format(members.activeLast30Days)} />
              <MetricRow label={t.postsPublished} value={numberFmt.format(members.postsPublished)} />
            </dl>

            {lives.enabled ? (
              <div className="group-stats__subsection">
                <h3 className="group-stats__subsection-title">{t.livesSection}</h3>
                <dl className="group-stats__metric-list">
                  {lives.label ? <MetricRow label={t.livesLabel} value={lives.label} /> : null}
                  <MetricRow label={t.livesAvg} value={numberFmt.format(lives.averageLives)} />
                  <MetricRow
                    label={t.livesFull}
                    value={numberFmt.format(lives.studentsWithFullLives)}
                  />
                  <MetricRow
                    label={t.livesZero}
                    value={numberFmt.format(lives.studentsWithZeroLives)}
                  />
                  <MetricRow
                    label={t.livesPurchased}
                    value={numberFmt.format(lives.extraLivesPurchased)}
                  />
                </dl>
              </div>
            ) : null}
          </section>
        </TexturedSurface>
      </div>
    </section>
  );
}
