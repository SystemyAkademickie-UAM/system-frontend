/**
 * @file groupReportFixture.js
 * @description Dane testowe zgodne z `GroupGamificationReport` / `GroupShopReport` (tylko do testów).
 */

const RANK_NOVICE = { id: 1, name: 'Nowicjusz', requiredPoints: 0 };
const RANK_EXPERT = { id: 2, name: 'Ekspert', requiredPoints: 100 };

export const FIXTURE_ACTIVITIES = [
  { id: 11, stageId: 1, stageName: 'Etap 1', name: 'Zadanie A', reward: 10, isVisible: true },
  { id: 12, stageId: 1, stageName: 'Etap 1', name: 'Zadanie B', reward: 20, isVisible: true },
  { id: 21, stageId: 2, stageName: 'Etap 2', name: 'Zadanie ukryte', reward: 30, isVisible: false },
];

function completed(activityId, reward) {
  return { activityId, status: 'completed', completedAt: '2026-12-01T10:00:00.000Z', reward };
}

function notCompleted(activityId, reward) {
  return { activityId, status: 'not_completed', completedAt: null, reward };
}

export function buildGamificationReportFixture(overrides = {}) {
  return {
    generatedAt: '2026-12-10T21:00:00.000Z',
    group: {
      id: 100001,
      name: 'Grupa testowa',
      currency: 'Monety',
      currencyEmoji: '🪙',
      livesEnabled: true,
      livesLabel: 'Życia',
    },
    activities: FIXTURE_ACTIVITIES,
    students: [
      {
        accountId: 1,
        name: 'Łukasz',
        surname: 'Żółć',
        nickname: 'lukasz_z',
        email: 'lukasz@example.test',
        rank: RANK_EXPERT,
        autoRank: true,
        currency: 40,
        totalEarned: 60,
        lives: 2,
        livesLost: 1,
        activities: {
          completed: 2,
          total: 3,
          items: [completed(11, 10), completed(12, 20), notCompleted(21, 30)],
        },
        badges: [
          { id: 1, name: 'Pierwszy krok', rarity: 'common', isSecret: false },
          { id: 2, name: 'Sekretna odznaka', rarity: 'legendary', isSecret: true },
        ],
        items: {
          owned: [{ itemId: 5, name: 'Eliksir', quantity: 1 }],
          purchased: [{ itemId: 5, name: 'Eliksir', price: 15, at: '2026-12-02T09:00:00.000Z' }],
          usedHistory: [{ itemId: 6, name: 'Pierścień', at: '2026-12-03T09:00:00.000Z' }],
          purchasedCount: 2,
          usedCount: 1,
        },
      },
      {
        accountId: 2,
        name: 'Anna',
        surname: 'Kowalska',
        nickname: 'ania',
        email: 'anna@example.test',
        rank: RANK_NOVICE,
        autoRank: false,
        currency: 10,
        totalEarned: 10,
        lives: 3,
        livesLost: 0,
        activities: {
          completed: 3,
          total: 3,
          items: [completed(11, 10), completed(12, 20), completed(21, 30)],
        },
        badges: [{ id: 1, name: 'Pierwszy krok', rarity: 'common', isSecret: false }],
        items: { owned: [], purchased: [], usedHistory: [], purchasedCount: 0, usedCount: 0 },
      },
      {
        accountId: 3,
        name: 'Bez',
        surname: 'Statystyk',
        nickname: 'zero',
        email: 'zero@example.test',
        rank: null,
        autoRank: true,
        currency: 0,
        totalEarned: 0,
        lives: 0,
        livesLost: 0,
        activities: { completed: 0, total: 3, items: [] },
        badges: [],
        items: { owned: [], purchased: [], usedHistory: [], purchasedCount: 0, usedCount: 0 },
      },
    ],
    ...overrides,
  };
}

export function buildShopReportFixture(overrides = {}) {
  return {
    generatedAt: '2026-12-10T21:05:00.000Z',
    group: { id: 100001, name: 'Grupa testowa', shopOpen: true },
    items: [
      {
        itemId: 5,
        name: 'Eliksir',
        categories: ['boost'],
        isExtraLife: false,
        isPublished: true,
        listed: true,
        basePrice: 15,
        minPrice: 10,
        stockQuantity: 4,
        perStudentLimit: 2,
        purchasedCount: 2,
        usedCount: 1,
        ownedNow: 1,
        revenue: 30,
        buyers: 1,
        lastPurchaseAt: '2026-12-02T09:00:00.000Z',
      },
      {
        itemId: null,
        name: 'Pierścień',
        categories: [],
        isExtraLife: true,
        isPublished: false,
        listed: false,
        basePrice: null,
        minPrice: null,
        stockQuantity: null,
        perStudentLimit: null,
        purchasedCount: 1,
        usedCount: 1,
        ownedNow: 0,
        revenue: 5,
        buyers: 1,
        lastPurchaseAt: null,
      },
    ],
    totals: { purchases: 3, uses: 2, revenue: 35, distinctBuyers: 1, itemsListed: 1, itemsNeverBought: 0 },
    ...overrides,
  };
}

export function buildShopPurchaseLogFixture() {
  return [
    {
      at: '2026-12-02T09:00:00.000Z',
      accountId: 1,
      student: 'Łukasz Żółć',
      itemId: 5,
      itemName: 'Eliksir',
      price: 15,
    },
  ];
}

/** Large generated group for pagination / performance checks. */
export function buildLargeGamificationReportFixture(studentCount) {
  const base = buildGamificationReportFixture();
  const students = Array.from({ length: studentCount }, (_, index) => ({
    ...base.students[1],
    accountId: 1000 + index,
    name: `Student${index}`,
    surname: 'Testowy',
    nickname: `nick${index}`,
    email: `student${index}@example.test`,
  }));
  return { ...base, students };
}
