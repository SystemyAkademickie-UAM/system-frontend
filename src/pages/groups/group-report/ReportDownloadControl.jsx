/**
 * @file ReportDownloadControl.jsx
 * @description Przycisk „Pobierz” otwiera modal formatu (PDF / CSV / Inne). Używana w centrum raportów i na stronie raportu grupy.
 */

import { useRef, useState } from 'react';
import { Button, useToast } from '../../../components/ui/index.js';
import { downloadReport, REPORT_FORMAT } from '../../../services/groupReports.api.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { toReportLang } from '../../../utils/reportFilename.js';
import ReportFormatModal from './ReportFormatModal.jsx';
import './ReportDownloadControl.css';

const DOWNLOAD__TEXTLABEL = { polish: 'Pobierz', english: 'Download' };
const DOWNLOADED__TEXTLABEL = { polish: 'Pobrano plik', english: 'Downloaded file' };

const EMPTY_SELECTION = Object.freeze({ params: {}, nameHints: {} });

/**
 * @param {{
 *   groupId: string | number,
 *   type: string,
 *   reportLabel: string,
 *   params?: object,
 *   pdfParams?: object,
 *   nameHints?: object,
 *   ensureSelection?: () => Promise<{ params?: object, nameHints?: object } | null>,
 *   disabled?: boolean,
 *   children?: import('react').ReactNode,
 * }} props
 * `params` are always sent; `pdfParams` (filters) only when the PDF format is selected.
 * `ensureSelection` asks for a stage / participant first; resolving `null` cancels the download.
 * `children` are extra actions (Print) rendered in the same row.
 */
export default function ReportDownloadControl({
  groupId,
  type,
  reportLabel,
  params = {},
  pdfParams = {},
  nameHints = {},
  ensureSelection,
  disabled = false,
  children,
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const { showSuccess } = useToast();
  const downloadButtonRef = useRef(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingSelection, setPendingSelection] = useState(EMPTY_SELECTION);
  const [isBusy, setIsBusy] = useState(false);
  const [busyFormat, setBusyFormat] = useState(null);
  const [error, setError] = useState('');

  const restoreFocus = () => {
    window.setTimeout(() => {
      downloadButtonRef.current?.focus();
    }, 0);
  };

  const handleOpen = async () => {
    if (isBusy) {
      return;
    }
    const selection = ensureSelection ? await ensureSelection() : EMPTY_SELECTION;
    if (!selection) {
      return;
    }
    setPendingSelection({
      params: selection.params ?? {},
      nameHints: selection.nameHints ?? {},
    });
    setError('');
    setIsModalOpen(true);
  };

  const handleClose = () => {
    if (isBusy) {
      return;
    }
    setIsModalOpen(false);
    setError('');
    restoreFocus();
  };

  const handlePickFormat = async (format) => {
    if (isBusy) {
      return;
    }
    setIsBusy(true);
    setBusyFormat(format);
    setError('');
    try {
      const result = await downloadReport({
        groupId,
        type,
        format,
        lang: toReportLang(LANGUAGE),
        params: {
          ...params,
          ...pendingSelection.params,
          ...(format === REPORT_FORMAT.pdf ? pdfParams : {}),
        },
        nameHints: { ...nameHints, ...pendingSelection.nameHints },
      });
      showSuccess(`${DOWNLOADED__TEXTLABEL[LANGUAGE]}: ${result.filename}`);
      setIsModalOpen(false);
      restoreFocus();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setIsBusy(false);
      setBusyFormat(null);
    }
  };

  return (
    <div className="report-download-control">
      <Button
        ref={downloadButtonRef}
        type="button"
        variant="primary"
        size="md"
        disabled={disabled || isBusy}
        aria-busy={isBusy}
        aria-label={`${DOWNLOAD__TEXTLABEL[LANGUAGE]}: ${reportLabel}`}
        onClick={handleOpen}
      >
        {DOWNLOAD__TEXTLABEL[LANGUAGE]}
      </Button>
      {children}
      <ReportFormatModal
        isOpen={isModalOpen}
        onClose={handleClose}
        reportLabel={reportLabel}
        type={type}
        isBusy={isBusy}
        busyFormat={busyFormat}
        error={error}
        onPickFormat={handlePickFormat}
      />
    </div>
  );
}
