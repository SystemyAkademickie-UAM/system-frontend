/**
 * @file JoinTokenQrModal.jsx
 * @description Podgląd kodu QR tokenu: SVG na białym tle, pobieranie PNG/SVG, druk i kopiowanie linku.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useEffect, useState } from 'react';

import { Button, Modal, useToast } from '../../../../components/ui/index.js';
import { JOIN_TOKEN_STATUS, QR_PNG_MIN_SIZE_PX } from '../../../../constants/joinToken.constants.js';
import { buildJoinUrl, renderQrPng, renderQrSvg } from '../../../../utils/qr/qrCode.js';
import { READLANGUAGECOOKIE } from '../../../../utils/LANGUAGECOOKIE.js';
import { formatAbsoluteDateTime, isExpiringSoon, resolveTokenStatus } from './joinTokenDisplay.js';
import { JoinTokenNoExpiryChip } from './JoinTokenChips.jsx';
import './JoinTokenQrPanel.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const TITLE__TEXTLABEL = { polish: 'Kod QR do grupy', english: 'Group QR code' };
const VALIDUNTIL__TEXTLABEL = { polish: 'Ważny do {date}', english: 'Valid until {date}' };
const NOEXPIRY__TEXTLABEL = {
  polish: 'Bezterminowy — ważny do unieważnienia',
  english: 'No expiry — valid until revoked',
};
const INSTRUCTION__TEXTLABEL = {
  polish: 'Zeskanuj, zaloguj się i potwierdź dołączenie',
  english: 'Scan, sign in and confirm joining',
};
const EXPIRINGSOON__TEXTLABEL = {
  polish: 'Ten kod wygasa w ciągu godziny.',
  english: 'This code expires within an hour.',
};
const REVOKED__TEXTLABEL = { polish: 'Kod unieważniony', english: 'Code revoked' };
const EXPIRED__TEXTLABEL = { polish: 'Kod wygasł', english: 'Code expired' };
const EXHAUSTED__TEXTLABEL = { polish: 'Limit użyć wyczerpany', english: 'Use limit reached' };
const DOWNLOADPNG__TEXTLABEL = { polish: 'Pobierz PNG', english: 'Download PNG' };
const DOWNLOADSVG__TEXTLABEL = { polish: 'Pobierz SVG', english: 'Download SVG' };
const PRINT__TEXTLABEL = { polish: 'Drukuj', english: 'Print' };
const COPYLINK__TEXTLABEL = { polish: 'Kopiuj link', english: 'Copy link' };
const COPIED__TEXTLABEL = { polish: 'Link skopiowany do schowka.', english: 'Link copied to clipboard.' };
const COPYFAILED__TEXTLABEL = { polish: 'Nie udało się skopiować linku.', english: 'Failed to copy the link.' };
const RENDERFAILED__TEXTLABEL = {
  polish: 'Nie udało się wygenerować kodu QR.',
  english: 'Failed to render the QR code.',
};
const QRALT__TEXTLABEL = { polish: 'Kod QR dołączenia do grupy', english: 'Group join QR code' };

const INACTIVE_STATUS_LABELS = {
  [JOIN_TOKEN_STATUS.revoked]: REVOKED__TEXTLABEL,
  [JOIN_TOKEN_STATUS.expired]: EXPIRED__TEXTLABEL,
  [JOIN_TOKEN_STATUS.exhausted]: EXHAUSTED__TEXTLABEL,
};

const DOWNLOAD_FILE_BASENAME = 'qr-dolaczanie';

/**
 * @param {Blob} blob
 * @param {string} filename
 */
function downloadBlob(blob, filename) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

// === ARKUSZ DO WYDRUKU ===
/**
 * Treść widoczna na ekranie i na wydruku (reszta okna jest ukrywana przez `@media print`).
 *
 * @param {Object} props
 * @param {string} props.svgMarkup
 * @param {string} props.groupName
 * @param {import('../../../../services/groupJoinTokens.api.js').JoinToken} props.token
 * @param {'polish' | 'english'} props.language
 */
export function JoinTokenSheet({ svgMarkup, groupName, token, language }) {
  const expiryLine = token.neverExpires || !token.expiresAt
    ? NOEXPIRY__TEXTLABEL[language]
    : VALIDUNTIL__TEXTLABEL[language].replace('{date}', formatAbsoluteDateTime(token.expiresAt, language));

  return (
    <div className="join-qr-sheet">
      <div
        className="join-qr-sheet__qr"
        role="img"
        aria-label={QRALT__TEXTLABEL[language]}
        dangerouslySetInnerHTML={{ __html: svgMarkup }}
      />
      <h3 className="join-qr-sheet__group">{groupName}</h3>
      <p className="join-qr-sheet__expiry" data-never-expires={token.neverExpires ? 'true' : 'false'}>{expiryLine}</p>
      <p className="join-qr-sheet__instruction">{INSTRUCTION__TEXTLABEL[language]}</p>
    </div>
  );
}

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {() => void} props.onClose
 * @param {import('../../../../services/groupJoinTokens.api.js').JoinToken | null} props.token
 * @param {string} props.groupName
 */
export default function JoinTokenQrModal({ isOpen, onClose, token, groupName }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const { showSuccess, showError } = useToast();
  const [svgMarkup, setSvgMarkup] = useState('');
  const [renderFailed, setRenderFailed] = useState(false);

  const joinUrl = token ? buildJoinUrl(window.location.origin, token.token) : '';

  useEffect(() => {
    if (!isOpen || !joinUrl) {
      return undefined;
    }
    let cancelled = false;
    setRenderFailed(false);
    setSvgMarkup('');
    renderQrSvg(joinUrl)
      .then((markup) => {
        if (!cancelled) {
          setSvgMarkup(markup);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRenderFailed(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, joinUrl]);

  if (!token) {
    return null;
  }

  const status = resolveTokenStatus(token);
  const isUsable = status === JOIN_TOKEN_STATUS.active;
  const inactiveLabel = INACTIVE_STATUS_LABELS[status];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      showSuccess(COPIED__TEXTLABEL[LANGUAGE]);
    } catch {
      showError(COPYFAILED__TEXTLABEL[LANGUAGE]);
    }
  };

  const handleDownloadPng = async () => {
    try {
      downloadBlob(await renderQrPng(joinUrl, QR_PNG_MIN_SIZE_PX), `${DOWNLOAD_FILE_BASENAME}-${token.id}.png`);
    } catch {
      showError(RENDERFAILED__TEXTLABEL[LANGUAGE]);
    }
  };

  const handleDownloadSvg = () => {
    downloadBlob(new Blob([svgMarkup], { type: 'image/svg+xml' }), `${DOWNLOAD_FILE_BASENAME}-${token.id}.svg`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={TITLE__TEXTLABEL[LANGUAGE]}
      showFooter={false}
      size="lg"
      className="join-qr-modal join-qr-modal--view"
    >
      <div className="join-qr-view">
        {inactiveLabel ? (
          <p className="join-qr-view__notice join-qr-view__notice--inactive" role="status">
            {inactiveLabel[LANGUAGE]}
          </p>
        ) : null}
        {isExpiringSoon(token, Date.now()) ? (
          <p className="join-qr-view__notice join-qr-view__notice--warning" role="status">
            {EXPIRINGSOON__TEXTLABEL[LANGUAGE]}
          </p>
        ) : null}
        {token.neverExpires ? <JoinTokenNoExpiryChip /> : null}

        {renderFailed ? (
          <p className="join-qr-form__error" role="alert">{RENDERFAILED__TEXTLABEL[LANGUAGE]}</p>
        ) : (
          <div className={isUsable ? '' : 'join-qr-view__qr--dimmed'}>
            <JoinTokenSheet svgMarkup={svgMarkup} groupName={groupName} token={token} language={LANGUAGE} />
          </div>
        )}

        <p className="join-qr-view__link">{joinUrl}</p>

        <div className="join-qr-view__actions">
          <Button variant="secondary" size="md" onClick={handleDownloadPng} disabled={!isUsable || renderFailed}>
            {DOWNLOADPNG__TEXTLABEL[LANGUAGE]}
          </Button>
          <Button variant="secondary" size="md" onClick={handleDownloadSvg} disabled={!isUsable || !svgMarkup}>
            {DOWNLOADSVG__TEXTLABEL[LANGUAGE]}
          </Button>
          <Button variant="secondary" size="md" onClick={() => window.print()} disabled={!isUsable || !svgMarkup}>
            {PRINT__TEXTLABEL[LANGUAGE]}
          </Button>
          <Button variant="primary" size="md" onClick={handleCopyLink} disabled={!isUsable}>
            {COPYLINK__TEXTLABEL[LANGUAGE]}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
