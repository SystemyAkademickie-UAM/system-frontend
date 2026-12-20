/**
 * @file RankingCountdown.jsx
 * @description Dynamiczny licznik czasu do startu lub zakończenia wyścigu (zsynchronizowany z czasem serwera).
 */

import { useEffect, useRef, useState } from 'react';
import { formatCountdown, formatRankingDateTime } from '../rankingHelpers.js';

/**
 * @param {Object} props
 * @param {string} props.targetIso
 * @param {number} [props.serverOffsetMs=0]
 * @param {string} props.label
 * @param {() => void} [props.onExpire]
 * @param {boolean} [props.compact=false]
 */
export default function RankingCountdown({
  targetIso,
  serverOffsetMs = 0,
  label,
  onExpire,
  compact = false,
}) {
  const expiredCalledRef = useRef(false);
  const [remainingMs, setRemainingMs] = useState(() => (
    new Date(targetIso).getTime() - (Date.now() + serverOffsetMs)
  ));

  useEffect(() => {
    expiredCalledRef.current = false;
    const targetMs = new Date(targetIso).getTime();
    if (Number.isNaN(targetMs)) {
      return undefined;
    }

    const update = () => {
      const next = targetMs - (Date.now() + serverOffsetMs);
      setRemainingMs(next);
      if (next <= 0 && !expiredCalledRef.current) {
        expiredCalledRef.current = true;
        onExpire?.();
      }
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [targetIso, serverOffsetMs, onExpire]);

  const parsed = formatCountdown(remainingMs);
  const formattedTarget = formatRankingDateTime(targetIso);
  const isUrgent = !parsed.expired && remainingMs < 60 * 60 * 1000;

  return (
    <div
      className={[
        'ranking-countdown',
        compact ? 'ranking-countdown--compact' : '',
        isUrgent ? 'ranking-countdown--urgent' : '',
        parsed.expired ? 'ranking-countdown--expired' : '',
      ].filter(Boolean).join(' ')}
      title={formattedTarget ? `${label}: ${formattedTarget}` : label}
    >
      <span className="ranking-countdown__label">{label}</span>
      <span className="ranking-countdown__value" aria-live="off">
        {parsed.expired ? 'Zakończono' : parsed.text}
      </span>
      {formattedTarget && !compact ? (
        <span className="ranking-countdown__date">{formattedTarget}</span>
      ) : null}
    </div>
  );
}
