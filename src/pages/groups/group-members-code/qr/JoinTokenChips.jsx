/**
 * @file JoinTokenChips.jsx
 * @description Znaczniki tokenu QR: status, „Bezterminowy” z ikoną nieskończoności oraz znacznik rodzaju „QR” w tabeli kodów.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useState } from 'react';

import { JOIN_TOKEN_STATUS } from '../../../../constants/joinToken.constants.js';
import { READLANGUAGECOOKIE } from '../../../../utils/LANGUAGECOOKIE.js';
import { QRNOLABEL__TEXTLABEL } from '../groupCodeRows.js';
import './joinTokenQr.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const STATUS__TEXTLABELS = {
  [JOIN_TOKEN_STATUS.active]: { polish: 'Aktywny', english: 'Active' },
  [JOIN_TOKEN_STATUS.expired]: { polish: 'Wygasł', english: 'Expired' },
  [JOIN_TOKEN_STATUS.revoked]: { polish: 'Unieważniony', english: 'Revoked' },
  [JOIN_TOKEN_STATUS.exhausted]: { polish: 'Wyczerpany', english: 'Exhausted' },
};

const NOEXPIRY__TEXTLABEL = { polish: 'Bezterminowy', english: 'No expiry' };

// === KOMPONENTY ===
/** @param {{ status: string }} props */
export function JoinTokenStatusChip({ status }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const label = STATUS__TEXTLABELS[status] ?? STATUS__TEXTLABELS[JOIN_TOKEN_STATUS.active];
  return (
    <span className={`join-qr-chip join-qr-chip--${status}`}>{label[LANGUAGE]}</span>
  );
}

export function JoinTokenNoExpiryChip() {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  return (
    <span className="join-qr-chip join-qr-chip--never">
      <span className="join-qr-chip__icon" aria-hidden="true">∞</span>
      {NOEXPIRY__TEXTLABEL[LANGUAGE]}
    </span>
  );
}

/** Znacznik „QR” przy wierszach tokenów QR w jednej tabeli kodów (zwykłe kody go nie mają). */
export function CodeKindBadge() {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  return (
    <span className="join-qr-chip join-qr-chip--kind" role="img" aria-label={QRNOLABEL__TEXTLABEL[LANGUAGE]}>
      QR
    </span>
  );
}
