/**
 * @file MembersCodeContent.jsx
 * @description Widok kodów grupy: jeden przycisk „Generuj nowy kod”, wybór rodzaju (zwykły / QR) i jedna tabela obu rodzajów kodów.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import {
  Button,
  ConfirmActions,
  DataTable,
  LoadingSpinner,
  Modal,
  SearchBar,
  useToast,
} from '../../../components/ui/index.js';
import { SVG_ICONS } from '../../../constants/svgIcons.js';
import { DataTableRowActions } from '../../../components/ui/DataTable/DataTable.jsx';
import SectionPageLayout from '../../../components/layout/sectionPage/SectionPageLayout.jsx';
import { getApiBaseUrl } from '../../../constants/api.constants.js';
import { ENROLLMENT_CODES_MAX_COUNT } from '../../../constants/fieldLimits.js';
import { JOIN_TOKEN_MAX_ACTIVE_PER_GROUP, JOIN_TOKEN_STATUS } from '../../../constants/joinToken.constants.js';
import { getOrCreateBrowserId } from '../../../auth/browserIdStorage.js';
import useGroupSubNav from '../../../navigation/useGroupSubNav.js';
import { buildJoinUrl } from '../../../utils/qr/qrCode.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import '../../../components/page/PageUnavailable.css';
import {
  CODE_ROW_KIND,
  buildGroupCodeRows,
  formatCodeExpiry,
  formatRowUses,
  isQrRow,
  isRowActive,
  matchesSearch,
  resolveRowExpiryTimestamp,
  resolveRowStatus,
  resolveRowTitle,
  resolveRowUseCount,
} from './groupCodeRows.js';
import MembersCodeContentWindow from './MembersCodeContentWindow.jsx';
import CodeTypeDialog from './qr/CodeTypeDialog.jsx';
import { CodeKindBadge, JoinTokenNoExpiryChip, JoinTokenStatusChip } from './qr/JoinTokenChips.jsx';
import JoinTokenCreateModal from './qr/JoinTokenCreateModal.jsx';
import JoinTokenQrModal from './qr/JoinTokenQrModal.jsx';
import { formatAbsoluteDateTime, formatRelativeTime } from './qr/joinTokenDisplay.js';
import useJoinTokens from './qr/useJoinTokens.js';
import './MembersCodeContent.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const FETCHERROR__TEXTLABEL = {
  polish: 'Nie udało się odczytać listy kodów.',
  english: 'Failed to read the list of codes.',
};

const FETCHSTATUSERROR__TEXTLABEL = {
  polish: 'Nie udało się pobrać kodów (status {status}).',
  english: 'Failed to fetch codes (status {status}).',
};

const DELETESTATUSERROR__TEXTLABEL = {
  polish: 'Nie udało się usunąć kodu (status {status}).',
  english: 'Failed to delete code (status {status}).',
};

const DELETESUCCESS__TEXTLABEL = {
  polish: 'Kod został usunięty.',
  english: 'Code deleted.',
};

const COPYSUCCESS__TEXTLABEL = {
  polish: 'Kod skopiowany do schowka.',
  english: 'Code copied to clipboard.',
};

const COPYERROR__TEXTLABEL = {
  polish: 'Nie udało się skopiować kodu.',
  english: 'Failed to copy code.',
};

const CODECOLUMN__TEXTLABEL = {
  polish: 'Kod / Etykieta',
  english: 'Code / Label',
};

const STATUSCOLUMN__TEXTLABEL = {
  polish: 'Status',
  english: 'Status',
};

const EXPIRESATCOLUMN__TEXTLABEL = {
  polish: 'Wygaśnięcie / Ważność',
  english: 'Expires / Validity',
};

const USES__TEXTLABEL = {
  polish: 'Użycia',
  english: 'Uses',
};

const CODEACTIVE__TEXTLABEL = {
  polish: 'Aktywny',
  english: 'Active',
};

const CODEINACTIVE__TEXTLABEL = {
  polish: 'Nieaktywny',
  english: 'Inactive',
};

const COPYCODELABEL__TEXTLABEL = {
  polish: 'Skopiuj kod',
  english: 'Copy code',
};

const COPYCODE__TEXTLABEL = {
  polish: 'Skopiuj kod dostępu',
  english: 'Copy access code',
};

const EDITCODE__TEXTLABEL = {
  polish: 'Edytuj kod',
  english: 'Edit code',
};

const EDITCODEDESCRIPTION__TEXTLABEL = {
  polish: 'Zmień wygaśnięcie, limit użyć lub status aktywności.',
  english: 'Change expiration, use limit, or activity status.',
};

const DELETECODE__TEXTLABEL = {
  polish: 'Usuń kod',
  english: 'Delete code',
};

const GENERATEBUTTON__TEXTLABEL = {
  polish: 'Generuj nowy kod',
  english: 'Generate new code',
};

const CODELLIMITREACHED__TEXTLABEL = {
  polish: `Osiągnięto limit ${ENROLLMENT_CODES_MAX_COUNT} kodów dostępu. Usuń kod, aby wygenerować nowy.`,
  english: `The limit of ${ENROLLMENT_CODES_MAX_COUNT} access codes has been reached. Delete a code to generate a new one.`,
};

const QRLIMITREACHED__TEXTLABEL = {
  polish: `Osiągnięto limit ${JOIN_TOKEN_MAX_ACTIVE_PER_GROUP} aktywnych kodów QR. Unieważnij kod, aby wygenerować nowy.`,
  english: `The limit of ${JOIN_TOKEN_MAX_ACTIVE_PER_GROUP} active QR codes has been reached. Revoke a code to generate a new one.`,
};

const SEARCHPLACEHOLDER__TEXTLABEL = {
  polish: 'Szukaj kodu...',
  english: 'Search code...',
};

const SEARCH__TEXTLABEL = {
  polish: 'Szukaj kodu dostępu',
  english: 'Search access code',
};

const EMPTY__TEXTLABEL = {
  polish: 'Brak kodów dostępu. Kliknij „{button}”, aby utworzyć pierwszy.',
  english: 'No access codes. Click "{button}" to create the first one.',
};

const DELETE__TEMPLATE = {
  polish: 'Usuń kod {code}',
  english: 'Delete code {code}',
};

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

const getRowId = (row) => row.rowId;
const isCodeRow = (row) => !isQrRow(row);

// === POMOCNICZE RENDERERY KOMÓREK ===
function renderStatusChip(row, language) {
  if (isQrRow(row)) {
    return <JoinTokenStatusChip status={resolveRowStatus(row)} />;
  }

  const isActive = isRowActive(row);
  return (
    <span
      className={[
        'members-code-table__status',
        isActive ? 'members-code-table__status--active' : 'members-code-table__status--inactive',
      ].join(' ')}
    >
      {isActive ? CODEACTIVE__TEXTLABEL[language] : CODEINACTIVE__TEXTLABEL[language]}
    </span>
  );
}

function renderExpiry(row, language) {
  if (!isQrRow(row)) {
    return <span className="members-code-table__meta">{formatCodeExpiry(row.source.expiresAt)}</span>;
  }

  const token = row.source;
  if (token.neverExpires || !token.expiresAt) {
    return <JoinTokenNoExpiryChip />;
  }
  return (
    <span className="members-code-table__expiry">
      {formatAbsoluteDateTime(token.expiresAt, language)}
      <span className="members-code-table__relative">
        {formatRelativeTime(token.expiresAt, Date.now(), language)}
      </span>
    </span>
  );
}

function renderRowTitle(row, language) {
  const titleClassName = isQrRow(row) ? 'members-code-table__label' : 'members-code-table__code';
  return (
    <span className="members-code-table__title">
      <span className={titleClassName}>{resolveRowTitle(row, language)}</span>
      {isQrRow(row) ? <CodeKindBadge /> : null}
    </span>
  );
}

function renderCodeTableCell(row, language) {
  return (
    <div className="members-code-table__code-cell">
      <span className="members-code-table__title--desktop">{renderRowTitle(row, language)}</span>
      <div className="members-code-table__code-mobile">
        <div className="members-code-table__code-headline">
          {renderRowTitle(row, language)}
          {renderStatusChip(row, language)}
        </div>
        <p className="members-code-table__code-meta-line">
          <span className="members-code-table__code-meta-part">
            <span className="members-code-table__code-meta-label">{EXPIRESATCOLUMN__TEXTLABEL[language]}</span>
            {' '}
            <span className="members-code-table__code-meta-value">{renderExpiry(row, language)}</span>
          </span>
          <span className="members-code-table__code-meta-separator" aria-hidden="true"> · </span>
          <span className="members-code-table__code-meta-part">
            <span className="members-code-table__code-meta-label">{USES__TEXTLABEL[language]}</span>
            {' '}
            <span className="members-code-table__code-meta-value">{formatRowUses(row)}</span>
          </span>
        </p>
      </div>
    </div>
  );
}

function CodeTableRow({ row, columns, rowActions, rowActionsPosition = 'end' }) {
  const actionsCell = rowActions ? (
    <td className="data-table__cell data-table__cell--actions">
      <DataTableRowActions row={row} rowActions={rowActions} />
    </td>
  ) : null;

  return (
    <tr
      className={[
        'data-table__row',
        isRowActive(row) ? 'members-code-table__row--active' : 'members-code-table__row--inactive',
      ].join(' ')}
    >
      {rowActionsPosition === 'start' ? actionsCell : null}
      {columns.map((column) => (
        <td
          key={column.key}
          className={[
            'data-table__cell',
            column.cellClassName,
            column.hiddenBelow ? `data-table__cell--hide-below-${column.hiddenBelow}` : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {column.render ? column.render(row) : String(row[column.key] ?? '')}
        </td>
      ))}
      {rowActionsPosition === 'end' ? actionsCell : null}
    </tr>
  );
}

// === GŁÓWNY KOMPONENT WIDOKU ===
export default function MembersCodeContent() {
  const { groupId } = useParams();
  const nav = useGroupSubNav('group-members');
  const { showSuccess, showError } = useToast();
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const joinTokens = useJoinTokens(groupId);

  const [errorMessage, setErrorMessage] = useState('');
  const [codes, setCodes] = useState([]);
  const [isCodesLoading, setIsCodesLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [windowOpen, setWindowOpen] = useState(false);
  const [isTypeDialogOpen, setIsTypeDialogOpen] = useState(false);
  const [isQrCreateOpen, setIsQrCreateOpen] = useState(false);
  const [qrToken, setQrToken] = useState(null);
  const [revokeTarget, setRevokeTarget] = useState(null);

  const [editCodeId, setEditCodeId] = useState(0);

  const isCodeLimitReached = codes.length >= ENROLLMENT_CODES_MAX_COUNT;
  const isQrLimitReached = joinTokens.isLimitReached;
  const areBothLimitsReached = isCodeLimitReached && isQrLimitReached;
  const isLoading = isCodesLoading || joinTokens.isLoading;
  const reloadJoinTokens = joinTokens.reload;
  const revokeJoinTokenRow = joinTokens.revoke;

  const rows = useMemo(() => buildGroupCodeRows(codes, joinTokens.tokens), [codes, joinTokens.tokens]);

  const fetchCodes = useCallback(async () => {
    setErrorMessage('');

    try {
      const base = getApiBaseUrl();
      const browserId = getOrCreateBrowserId();
      const url = `${base}/groups/${groupId}/enrollment-codes`;

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserId,
        },
      });

      const responseText = await response.text();
      let data;

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(FETCHERROR__TEXTLABEL[LANGUAGE]);
      }

      if (!response.ok) {
        throw new Error(FETCHSTATUSERROR__TEXTLABEL[LANGUAGE].replace('{status}', response.status));
      }

      setCodes(Array.isArray(data) ? data : []);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setErrorMessage(message);
    } finally {
      setIsCodesLoading(false);
    }
  }, [groupId, LANGUAGE]);

  useEffect(() => {
    fetchCodes();
  }, [fetchCodes]);

  const handleDeleteCode = useCallback(async (codeId) => {
    setErrorMessage('');

    try {
      const base = getApiBaseUrl();
      const browserId = getOrCreateBrowserId();
      const url = `${base}/groups/${groupId}/enrollment-codes/${codeId}`;

      const response = await fetch(url, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserId,
        },
      });

      if (response.status < 200 || response.status >= 300) {
        setErrorMessage(DELETESTATUSERROR__TEXTLABEL[LANGUAGE].replace('{status}', response.status));
        return;
      }

      showSuccess(DELETESUCCESS__TEXTLABEL[LANGUAGE]);
      await fetchCodes();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setErrorMessage(message);
    }
  }, [fetchCodes, groupId, LANGUAGE, showSuccess]);

  const openGenerateWindow = useCallback(() => {
    if (isCodeLimitReached) {
      showError(CODELLIMITREACHED__TEXTLABEL[LANGUAGE]);
      return;
    }
    setEditCodeId(0);
    setWindowOpen(true);
  }, [isCodeLimitReached, showError, LANGUAGE]);

  const openEditWindow = useCallback((codeId) => {
    setEditCodeId(codeId);
    setWindowOpen(true);
  }, []);

  const closeWindow = useCallback(() => {
    setWindowOpen(false);
    setEditCodeId(0);
  }, []);

  const handleSaved = useCallback(() => {
    fetchCodes();
  }, [fetchCodes]);

  const handleSelectKind = useCallback((kind) => {
    setIsTypeDialogOpen(false);
    if (kind === CODE_ROW_KIND.qr) {
      setIsQrCreateOpen(true);
      return;
    }
    openGenerateWindow();
  }, [openGenerateWindow]);

  const handleQrCreated = useCallback((token) => {
    setIsQrCreateOpen(false);
    setQrToken({ ...token, status: JOIN_TOKEN_STATUS.active });
    reloadJoinTokens();
  }, [reloadJoinTokens]);

  const handleCopyCode = useCallback(async (code) => {
    try {
      await navigator.clipboard.writeText(code.code);
      showSuccess(COPYSUCCESS__TEXTLABEL[LANGUAGE]);
    } catch {
      showError(COPYERROR__TEXTLABEL[LANGUAGE]);
    }
  }, [showError, showSuccess, LANGUAGE]);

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
    const result = await revokeJoinTokenRow(target);
    if (!result.ok) {
      showError(result.error);
      return;
    }
    showSuccess(REVOKED__TEXTLABEL[LANGUAGE]);
  }, [revokeTarget, revokeJoinTokenRow, showSuccess, showError, LANGUAGE]);

  const columns = useMemo(() => [
    {
      key: 'title',
      label: CODECOLUMN__TEXTLABEL[LANGUAGE],
      sort: 'text',
      className: 'members-code-table__th--code',
      colClassName: 'members-code-table__col--code',
      cellClassName: 'members-code-table__cell--code',
      accessor: (row) => resolveRowTitle(row, LANGUAGE),
      render: (row) => renderCodeTableCell(row, LANGUAGE),
    },
    {
      key: 'status',
      label: STATUSCOLUMN__TEXTLABEL[LANGUAGE],
      sort: 'text',
      width: '156px',
      className: 'members-code-table__th--status',
      colClassName: 'members-code-table__col--status',
      cellClassName: 'members-code-table__cell--status',
      mobileHidden: true,
      accessor: resolveRowStatus,
      render: (row) => renderStatusChip(row, LANGUAGE),
    },
    {
      key: 'expiresAt',
      label: EXPIRESATCOLUMN__TEXTLABEL[LANGUAGE],
      sort: 'number',
      width: '224px',
      className: 'members-code-table__th--expires',
      colClassName: 'members-code-table__col--expires',
      mobileHidden: true,
      accessor: resolveRowExpiryTimestamp,
      render: (row) => renderExpiry(row, LANGUAGE),
    },
    {
      key: 'uses',
      label: USES__TEXTLABEL[LANGUAGE],
      sort: 'number',
      width: '104px',
      className: 'members-code-table__th--uses',
      colClassName: 'members-code-table__col--uses',
      mobileHidden: true,
      accessor: resolveRowUseCount,
      render: (row) => <span className="members-code-table__meta">{formatRowUses(row)}</span>,
    },
  ], [LANGUAGE]);

  const rowActions = useMemo(() => ({
    inlineActions: [
      {
        id: 'copy',
        label: COPYCODELABEL__TEXTLABEL[LANGUAGE],
        iconFile: SVG_ICONS.actions.copy,
        ariaLabel: COPYCODE__TEXTLABEL[LANGUAGE],
        isVisible: isCodeRow,
        onSelect: (row) => handleCopyCode(row.source),
      },
      {
        id: 'show-qr',
        label: SHOWQR__TEXTLABEL[LANGUAGE],
        iconFile: SVG_ICONS.actions.show,
        ariaLabel: SHOWQR__TEXTLABEL[LANGUAGE],
        isVisible: isQrRow,
        onSelect: (row) => setQrToken(row.source),
      },
      {
        id: 'copy-link',
        label: COPYLINK__TEXTLABEL[LANGUAGE],
        iconFile: SVG_ICONS.actions.copy,
        ariaLabel: COPYLINK__TEXTLABEL[LANGUAGE],
        isVisible: isQrRow,
        onSelect: (row) => handleCopyLink(row.source),
      },
    ],
    menuItems: [
      {
        id: 'edit',
        label: EDITCODE__TEXTLABEL[LANGUAGE],
        description: EDITCODEDESCRIPTION__TEXTLABEL[LANGUAGE],
        isVisible: isCodeRow,
        onSelect: (row) => openEditWindow(row.source.id),
      },
    ],
    canDelete: (row) => isCodeRow(row) || resolveRowStatus(row) !== JOIN_TOKEN_STATUS.revoked,
    onDelete: (row) => (isQrRow(row) ? setRevokeTarget(row.source) : handleDeleteCode(row.source.id)),
    deleteLabel: (row) => (isQrRow(row) ? REVOKE__TEXTLABEL[LANGUAGE] : DELETECODE__TEXTLABEL[LANGUAGE]),
    deleteAriaLabel: (row) => (
      isQrRow(row)
        ? REVOKEARIA__TEXTLABEL[LANGUAGE]
        : DELETE__TEMPLATE[LANGUAGE].replace('{code}', row.source.code)
    ),
  }), [handleCopyCode, handleCopyLink, handleDeleteCode, openEditWindow, LANGUAGE]);

  const search = useMemo(() => ({
    value: searchQuery,
    onChange: (event) => setSearchQuery(event.target.value),
    external: true,
    filter: (row, query) => matchesSearch(row, query, LANGUAGE),
  }), [searchQuery, LANGUAGE]);

  const codeLimitMessage = isCodeLimitReached ? CODELLIMITREACHED__TEXTLABEL[LANGUAGE] : '';
  const qrLimitMessage = isQrLimitReached ? QRLIMITREACHED__TEXTLABEL[LANGUAGE] : '';

// === RENDEROWANIE WIDOKU ===
  return (
    <SectionPageLayout
      className="page-unavailable members-page members-code-page"
      title={nav.sectionTitle}
      subNavItems={nav.items}
      subNavAriaLabel={nav.ariaLabel}
      toolbar={(
        <>
          <div className="maq-section-page__toolbar-start">
            <Button
              variant="primary"
              size="md"
              className="members-code-page__add-btn"
              onClick={() => setIsTypeDialogOpen(true)}
              disabled={areBothLimitsReached}
              title={areBothLimitsReached ? `${codeLimitMessage} ${qrLimitMessage}` : undefined}
            >
              {GENERATEBUTTON__TEXTLABEL[LANGUAGE]}
            </Button>
          </div>
          <div className="maq-section-page__toolbar-end">
            <SearchBar
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={SEARCHPLACEHOLDER__TEXTLABEL[LANGUAGE]}
              name="enrollment-code-search"
              className="members-page__search"
              aria-label={SEARCH__TEXTLABEL[LANGUAGE]}
            />
          </div>
        </>
      )}
    >
      {errorMessage ? (
        <p className="members-code-page__error" role="alert">{errorMessage}</p>
      ) : null}

      {joinTokens.loadError ? (
        <p className="members-code-page__error" role="alert">{joinTokens.loadError}</p>
      ) : null}

      {!isLoading && isCodeLimitReached ? (
        <p className="members-code-page__limit-notice page-unavailable__notice" role="status">
          {codeLimitMessage}
        </p>
      ) : null}

      {isLoading ? (
        <LoadingSpinner size="lg" />
      ) : rows.length === 0 ? (
        <p className="members-code-page__empty page-unavailable__notice">
          {EMPTY__TEXTLABEL[LANGUAGE].replace('{button}', GENERATEBUTTON__TEXTLABEL[LANGUAGE])}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          rowKey={getRowId}
          rowActions={rowActions}
          renderRow={CodeTableRow}
          getMobileItemClassName={(row) => (
            isRowActive(row) ? 'members-code-table__row--active' : 'members-code-table__row--inactive'
          )}
          search={search}
          paginationAriaLabel="Nawigacja stron kodów dostępu"
          className="members-code-table"
        />
      )}

      <CodeTypeDialog
        isOpen={isTypeDialogOpen}
        onClose={() => setIsTypeDialogOpen(false)}
        onSelect={handleSelectKind}
        codeLimitMessage={codeLimitMessage}
        qrLimitMessage={qrLimitMessage}
      />

      {windowOpen ? (
        <MembersCodeContentWindow
          popupclose={closeWindow}
          groupId={groupId}
          editCodeId={editCodeId}
          onsaved={handleSaved}
        />
      ) : null}

      {isQrCreateOpen ? (
        <JoinTokenCreateModal
          isOpen
          onClose={() => setIsQrCreateOpen(false)}
          groupId={groupId}
          onCreated={handleQrCreated}
        />
      ) : null}

      <JoinTokenQrModal
        isOpen={qrToken !== null}
        onClose={() => setQrToken(null)}
        token={qrToken}
        groupName={joinTokens.groupName}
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
    </SectionPageLayout>
  );
}
