import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/groupStatistics.api.js', () => ({
  GROUP_STATS_MANUAL_REFRESH_COOLDOWN_MS: 10_000,
  fetchGroupStatistics: vi.fn(),
  invalidateGroupStatisticsClientCache: vi.fn(),
}));

import { fetchGroupStatistics } from '../../../services/groupStatistics.api.js';
import GroupStatisticsContent from './GroupStatisticsContent.jsx';

const FULL_STATS = {
  groupId: 100005,
  generatedAt: '2026-12-10T20:15:30.000Z',
  cacheTtlSeconds: 60,
  currencyMeta: { name: 'Marchewki', emoji: '🥕' },
  members: { enrolledStudents: 24, activeLast7Days: 18, activeLast30Days: 22, postsPublished: 5 },
  currency: {
    totalEarned: 2400,
    totalCurrentBalance: 1650,
    totalSpent: 750,
    averageEarned: 100,
    averageBalance: 68.8,
    medianEarned: 95,
    maxCurrentBalance: 185,
    maxTotalEarned: 250,
  },
  badges: {
    totalAvailable: 6,
    totalEarned: 34,
    uniqueBadgesEarned: 5,
    studentsWithBadge: 19,
    averagePerStudent: 1.4,
    maxEarnedBySingleStudent: 5,
    byTier: [
      { tierId: 1, tierName: 'Zwykłe', defaultKey: 'common', color: '#859584', availableCount: 3, earnedCount: 20 },
      { tierId: 2, tierName: 'Rzadkie', defaultKey: 'rare', color: '#ff9142', availableCount: 3, earnedCount: 14 },
    ],
    mostPopular: [
      { badgeId: 10, name: 'Szybki start', isSecret: false, earnedCount: 18, sharePercent: 75 },
      { badgeId: 11, name: null, isSecret: true, earnedCount: 4, sharePercent: 16.7 },
    ],
  },
  shop: {
    publishedItems: 4,
    totalPurchased: 15,
    totalUsed: 9,
    currentlyHeldInInventories: 6,
    totalCurrencySpent: 750,
    mostPopularItems: [
      { itemId: 40, name: 'Dodatkowe 15 minut', isExtraLife: false, purchaseCount: 7 },
    ],
  },
  activities: {
    totalStages: 2,
    totalActivities: 6,
    totalCompletions: 108,
    averageCompletionRatePercent: 75,
    maxCompletedBySingleStudent: 6,
    stageBreakdown: [
      { stageId: 1, name: 'Etap wstępny', activitiesCount: 3, completionsCount: 60, completionRatePercent: 83.3 },
    ],
  },
  ranks: {
    totalRanks: 2,
    assignedStudents: 20,
    distribution: [
      { rankId: 1, name: 'Nowicjusz', requiredPoints: 0, studentsCount: 8, sharePercent: 33.3 },
      { rankId: 2, name: 'Weteran', requiredPoints: 100, studentsCount: 12, sharePercent: 50 },
    ],
  },
  lives: {
    enabled: true,
    label: 'Tarcze',
    maxLives: 3,
    startingLives: 3,
    averageLives: 2.5,
    studentsWithFullLives: 16,
    studentsWithZeroLives: 2,
    extraLivesPurchased: 3,
  },
};

describe('GroupStatisticsContent', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderPage() {
    await act(async () => {
      root.render(
        createElement(
          MemoryRouter,
          { initialEntries: ['/groups/100005/statistics'] },
          createElement(
            Routes,
            null,
            createElement(Route, {
              path: '/groups/:groupId/statistics',
              element: createElement(GroupStatisticsContent),
            }),
          ),
        ),
      );
    });
  }

  it('renders loading state before API resolves', async () => {
    fetchGroupStatistics.mockReturnValue(new Promise(() => {}));
    await renderPage();
    expect(container.querySelector('[role="status"]')?.textContent).toContain('Wczytywanie statystyk grupy');
  });

  it('renders KPI cards, economy, badges with masked secrets, shop, activities, ranks, and lives anonymously', async () => {
    fetchGroupStatistics.mockResolvedValue({ ok: true, status: 200, stats: FULL_STATS });
    await renderPage();

    const text = container.textContent;
    expect(text).toContain('Statystyki grupy');
    expect(text).toContain('24');
    expect(text).toContain('185');
    expect(text).toContain('Szybki start');
    expect(text).toContain('Tajna odznaka');
    expect(text).toContain('Dodatkowe 15 minut');
    expect(text).toContain('Etap wstępny');
    expect(text).toContain('Weteran');
    expect(text).toContain('System żyć');
    expect(text).toContain('Tarcze');
    expect(text).toContain('dane nie ujawniają tożsamości osób studiujących');
    expect(text).not.toContain('Osoby dokonujące zakupów');
  });

  it('renders accessible alert on error and retries on button click', async () => {
    fetchGroupStatistics
      .mockResolvedValueOnce({ ok: false, status: 403, stats: null, error: 'Tylko członkowie grupy mogą przeglądać statystyki.' })
      .mockResolvedValueOnce({ ok: true, status: 200, stats: FULL_STATS });

    await renderPage();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Tylko członkowie grupy');

    const retryButton = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Spróbuj ponownie'),
    );
    expect(retryButton).toBeTruthy();

    await act(async () => {
      retryButton.click();
    });
    expect(container.textContent).toContain('Szybki start');
  });

  it('enforces refresh button cooldown and avoids background polling when tab is hidden', async () => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'hidden',
    });

    fetchGroupStatistics.mockResolvedValue({ ok: true, status: 200, stats: FULL_STATS });
    await renderPage();
    expect(fetchGroupStatistics).toHaveBeenCalledTimes(1);

    // Advance 3 minutes while tab is hidden -> zero extra fetches
    await act(async () => {
      vi.advanceTimersByTime(180_000);
    });
    expect(fetchGroupStatistics).toHaveBeenCalledTimes(1);

    // Manual refresh triggers 1 forceRefresh and disables button during 10s cooldown
    const refreshButton = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Odśwież'),
    );
    await act(async () => {
      refreshButton.click();
    });
    expect(fetchGroupStatistics).toHaveBeenCalledTimes(2);
    expect(fetchGroupStatistics).toHaveBeenLastCalledWith('100005', { forceRefresh: true });

    await act(async () => {
      refreshButton.click();
    });
    expect(fetchGroupStatistics).toHaveBeenCalledTimes(2);
  });
});
