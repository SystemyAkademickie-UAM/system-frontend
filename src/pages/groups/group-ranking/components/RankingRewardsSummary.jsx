/**
 * @file RankingRewardsSummary.jsx
 * @description Podsumowanie nagród przewidzianych za 1. lub pierwsze 3 miejsca w wyścigu.
 */

import { CurrencyDisplay } from '../../../../components/ui/index.js';

/**
 * @param {Object} props
 * @param {Array<{ place: number, currencyAmount: number, items?: Array<{ itemId?: number | null, itemName: string, quantity: number }> }>} props.rewards
 * @param {number} props.winnerCount
 * @param {string | null | undefined} [props.currencySymbol]
 */
export default function RankingRewardsSummary({ rewards = [], winnerCount = 1, currencySymbol }) {
  const visiblePlaces = [];
  for (let place = 1; place <= (winnerCount === 3 ? 3 : 1); place += 1) {
    const found = rewards.find((r) => r.place === place) ?? { place, currencyAmount: 0, items: [] };
    visiblePlaces.push(found);
  }

  return (
    <div className="ranking-rewards">
      <span className="ranking-rewards__heading">
        {winnerCount === 3 ? 'Nagrody (pierwsze 3 miejsca)' : 'Nagroda (1. miejsce)'}
      </span>
      <div className="ranking-rewards__grid">
        {visiblePlaces.map((reward) => {
          const hasCurrency = (reward.currencyAmount ?? 0) > 0;
          const items = Array.isArray(reward.items) ? reward.items : [];
          const hasAny = hasCurrency || items.length > 0;

          return (
            <div key={reward.place} className={`ranking-rewards__card ranking-rewards__card--place-${reward.place}`}>
              <span className="ranking-rewards__place">{reward.place}. miejsce</span>
              {!hasAny ? (
                <span className="ranking-rewards__empty">Brak nagrody rzeczowej</span>
              ) : (
                <div className="ranking-rewards__items">
                  {hasCurrency ? (
                    <span className="ranking-rewards__chip ranking-rewards__chip--currency">
                      <CurrencyDisplay
                        amount={`+${reward.currencyAmount}`}
                        symbol={currencySymbol || undefined}
                        size="sm"
                      />
                    </span>
                  ) : null}
                  {items.map((item, idx) => (
                    <span key={`${item.itemId ?? item.itemName}-${idx}`} className="ranking-rewards__chip">
                      {item.itemName}
                      {item.quantity > 1 ? ` x${item.quantity}` : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
