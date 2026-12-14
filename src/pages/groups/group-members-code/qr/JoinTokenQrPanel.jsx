/**
 * @file JoinTokenQrPanel.jsx
 * @description Panel „Kody QR” na stronie kodów dostępu grupy: lista tokenów, tworzenie, podgląd QR, kopiowanie, unieważnianie.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Button,
  ConfirmActions,
  DataTable,
  LoadingSpinner,
  Modal,
  useToast,
} from '../../../../components/ui/index.js';
import { SVG_ICONS } from '../../../../constants/svgIcons.js';
import {
  JOIN_TOKEN_MAX_ACTIVE_PER_GROUP,
  JOIN_TOKEN_STATUS,
} from '../../../../constants/joinToken.constants.js';
import { fetchGroupById } from '../../../../services/groups.api.js';
import { listJoinTokens, revokeJoinToken } from '../../../../services/groupJoinTokens.api.js';
import { buildJoinUrl } from '../../../../utils/qr/qrCode.js';
import { READLANGUAGECOOKIE } from '../../../../utils/LANGUAGECOOKIE.js';
import { JoinTokenNoExpiryChip, JoinTokenStatusChip } from './JoinTokenChips.jsx';
import JoinTokenCreateModal from './JoinTokenCreateModal.jsx';
import JoinTokenQrModal from './JoinTokenQrModal.jsx';
import { formatAbsoluteDateTime, formatRelativeTime, resolveTokenStatus } from './joinTokenDisplay.js';
import './JoinTokenQrPanel.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const TITLE__TEXTLABEL = { polish: 'Kody QR', english: 'QR codes' };
const DESCRIPTION__TEXTLABEL = {
  polish: 'Student skanuje kod, loguje się i potwierdza dołączenie do grupy.',
  english: 'A student scans the code, signs in and confirms joining the group.',
};
const GENERATE__TEXTLABEL = { polish: 'Generuj kod QR', english: 'Generate QR code' };
const LOADING__TEXTLABEL = { polish: 'Ładowanie kodów QR...', english: 'Loading QR codes...' };
const EMPTY__TEXTLABEL = { polish: 'Brak kodów QR.', english: 'No QR codes.' };
const LOADERROR__TEXTLABEL = { polish: 'Nie udało się pobrać kodów QR.', english: 'Failed to load QR codes.' };
const LABELCOLUMN__TEXTLABEL = { polish: 'Etykieta', english: 'Label' };
const STATUSCOLUMN__TEXTLABEL = { polish: 'Status', english: 'Status' };
const EXPIRYCOLUMN__TEXTLABEL = { polish: 'Ważność', english: 'Validity' };
const USESCOLUMN__TEXTLABEL = { polish: 'Użycia', english: 'Uses' };
const NOLABEL__TEXTLABEL = { polish: 'Kod QR', english: 'QR code' };
const SHOWQR__TEXTLABEL = { polish: 'Pokaż kod QR', english: 'Show QR code' };
const COPYLINK__TEXTLABEL = { polish: 'Kopiuj link', english: 'Copy link' };
const COPIED__TEXTLABEL = { polish: 'Link skopiowany do schowka.', english: 'Link copied to clipboard.' };
const COPYFAILED__TEXTLABEL = { polish: 'Nie udało się skopiować linku.', english: 'Failed to copy the link.' };
const REVOKE__TEXTLABEL = { polish: 'Unieważnij', english: 'Revoke' };
const REVOKEARIA__TEXTLABEL = { polish: 'Unieważnij kod QR', english: 'Revoke QR code' };
const REVOKETITLE__TEXTLABEL = { polish: 'Unieważnić kod QR?', english: 'Revoke the QR code?' };
const REVOKEBODY__TEXTLABEL = {
  polish: 'Kod przestanie działać natychmiast. Nikt nie dołączy do grupy za jego pomocą.',
  english: 'The code stops working immediately. Nobody will be able to join the group with it.',
};
const CANCEL__TEXTLABEL = { polish: 'Anuluj', english: 'Cancel' };
const REVOKED__TEXTLABEL = { polish: 'Kod QR został unieważniony.', english: 'QR code revoked.' };
const REVOKEFAILED__TEXTLABEL = { polish: 'Nie udało się unieważnić kodu QR.', english: 'Failed to revoke the QR code.' };

/** @param {number} useCount @param {number | null} maxUses */
function formatUses(useCount, maxUses) {
  return `${useCount} / ${maxUses ?? '∞'}`;
}

// === GŁÓWNY KOMPONENT WIDOKU ===
/** @param {{ groupId: string | number }} props */
export default function JoinTokenQrPanel({ groupId }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const { showSuccess, showError } = useToast();

  const [tokens, setTokens] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [groupName, setGroupName] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [qrToken, setQrToken] = useState(null);
  const [revokeTarget, setRevokeTarget] = useState(null);

  const activeCount = tokens.filter((token) => resolveTokenStatus(token) === JOIN_TOKEN_STATUS.active).length;
  const isLimitReached = activeCount >= JOIN_TOKEN_MAX_ACTIVE_PER_GROUP;

  const loadTokens = useCallback(async () => {
    const result = await listJoinTokens(groupId);
    if (!result.ok) {
      setLoadError(result.error || LOADERROR__TEXTLABEL[LANGUAGE]);
      setIsLoading(false);
      return;
    }
    setLoadError('');
    setTokens(result.tokens);
    setIsLoading(false);
  }, [groupId, LANGUAGE]);

  useEffect(() => {
    loadTokens();
  }, [loadTokens]);

  useEffect(() => {
    let cancelled = false;
    fetchGroupById(String(groupId)).then((group) => {
      if (!cancelled && group) {
        setGroupName(group.storyName);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [groupId]);

  const handleCreated = useCallback((token) => {
    setIsCreateOpen(false);
    setQrToken({ ...token, status: JOIN_TOKEN_STATUS.active });
    loadTokens();
  }, [loadTokens]);

  const handleCopyLink = useCallback(async (token) => {
    try {
      await navigator.clipboard.writeText(buildJoinUrl(window.location.origin, token.token));
      showSuccess(COPIED__TEXTLABEL[LANGUAGE]);
    } catch {
      showError(COPYFAILED__TEXTLABEL[LANGUAGE]);
    }
  }, [showSuccess, showError, LANGUAGE]);

  const handleConfirmRevoke = useCallback(async () => {
    const target = revokeTarget;
    setRevokeTarget(null);
    const result = await revokeJoinToken(groupId, target.id);
    if (!result.ok) {
      showError(result.error || REVOKEFAILED__TEXTLABEL[LANGUAGE]);
      return;
    }
    showSuccess(REVOKED__TEXTLABEL[LANGUAGE]);
    await loadTokens();
  }, [revokeTarget, groupId, loadTokens, showSuccess, showError, LANGUAGE]);

  const columns = useMemo(() => [
    {
      key: 'label',
      label: LABELCOLUMN__TEXTLABEL[LANGUAGE],
      render: (token) => token.label || NOLABEL__TEXTLABEL[LANGUAGE],
    },
    {
      key: 'status',
      label: STATUSCOLUMN__TEXTLABEL[LANGUAGE],
      render: (token) => <JoinTokenStatusChip status={resolveTokenStatus(token)} />,
    },
    {
      key: 'expiresAt',
      label: EXPIRYCOLUMN__TEXTLABEL[LANGUAGE],
      mobileHidden: true,
      render: (token) => {
        if (token.neverExpires || !token.expiresAt) {
          return <JoinTokenNoExpiryChip />;
        }
        return (
          <span className="join-qr-table__expiry">
            {formatAbsoluteDateTime(token.expiresAt, LANGUAGE)}
            <span className="join-qr-table__relative">
              {formatRelativeTime(token.expiresAt, Date.now(), LANGUAGE)}
            </span>
          </span>
        );
      },
    },
    {
      key: 'uses',
      label: USESCOLUMN__TEXTLABEL[LANGUAGE],
      mobileHidden: true,
      render: (token) => formatUses(token.useCount, token.maxUses),
    },
  ], [LANGUAGE]);

  const rowActions = useMemo(() => ({
    inlineActions: [
      {
        id: 'show-qr',
        label: SHOWQR__TEXTLABEL[LANGUAGE],
        iconFile: SVG_ICONS.actions.show,
        ariaLabel: SHOWQR__TEXTLABEL[LANGUAGE],
        onSelect: setQrToken,
      },
      {
        id: 'copy-link',
        label: COPYLINK__TEXTLABEL[LANGUAGE],
        iconFile: SVG_ICONS.actions.copy,
        ariaLabel: COPYLINK__TEXTLABEL[LANGUAGE],
        onSelect: handleCopyLink,
      },
    ],
    canDelete: (token) => resolveTokenStatus(token) !== JOIN_TOKEN_STATUS.revoked,
    onDelete: setRevokeTarget,
    deleteLabel: REVOKE__TEXTLABEL[LANGUAGE],
    deleteAriaLabel: () => REVOKEARIA__TEXTLABEL[LANGUAGE],
  }), [handleCopyLink, LANGUAGE]);

  return (
    <section className="join-qr-panel" aria-labelledby="join-qr-panel-title">
      <div className="join-qr-panel__head">
        <div>
          <h2 id="join-qr-panel-title" className="join-qr-panel__title">{TITLE__TEXTLABEL[LANGUAGE]}</h2>
          <p className="join-qr-panel__description">{DESCRIPTION__TEXTLABEL[LANGUAGE]}</p>
        </div>
        <Button variant="primary" size="md" onClick={() => setIsCreateOpen(true)} disabled={isLimitReached}>
          {GENERATE__TEXTLABEL[LANGUAGE]}
        </Button>
      </div>

      {loadError ? <p className="join-qr-form__error" role="alert">{loadError}</p> : null}

      {isLoading ? (
        <LoadingSpinner size="lg" label={LOADING__TEXTLABEL[LANGUAGE]} />
      ) : null}

      {!isLoading && tokens.length === 0 && !loadError ? (
        <p className="join-qr-panel__empty">{EMPTY__TEXTLABEL[LANGUAGE]}</p>
      ) : null}

      {!isLoading && tokens.length > 0 ? (
        <DataTable
          columns={columns}
          data={tokens}
          rowKey="id"
          rowActions={rowActions}
          className="join-qr-table"
          paginationAriaLabel={TITLE__TEXTLABEL[LANGUAGE]}
        />
      ) : null}

      {isCreateOpen ? (
        <JoinTokenCreateModal
          isOpen
          onClose={() => setIsCreateOpen(false)}
          groupId={groupId}
          onCreated={handleCreated}
        />
      ) : null}

      <JoinTokenQrModal
        isOpen={qrToken !== null}
        onClose={() => setQrToken(null)}
        token={qrToken}
        groupName={groupName}
      />

      <Modal
        isOpen={revokeTarget !== null}
        onClose={() => setRevokeTarget(null)}
        title={REVOKETITLE__TEXTLABEL[LANGUAGE]}
        showFooter={false}
        size="sm"
        className="join-qr-modal"
      >
        <p>{REVOKEBODY__TEXTLABEL[LANGUAGE]}</p>
        <ConfirmActions
          onReject={() => setRevokeTarget(null)}
          onConfirm={handleConfirmRevoke}
          rejectLabel={CANCEL__TEXTLABEL[LANGUAGE]}
          confirmLabel={REVOKE__TEXTLABEL[LANGUAGE]}
        />
      </Modal>
    </section>
  );
}
