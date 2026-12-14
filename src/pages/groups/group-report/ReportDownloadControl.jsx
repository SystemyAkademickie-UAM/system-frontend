/**
 * @file ReportDownloadControl.jsx
 * @description Wspólna kontrolka pobierania raportu: wybór formatu (CSV / JSON / XML / PDF, ostatni wybór zapamiętany)
 * i przycisk „Pobierz”. Używana w centrum raportów oraz na stronie raportu grupy.
 */

import { useId, useState } from 'react';
import { Button, useToast } from '../../../components/ui/index.js';
import { downloadReport, REPORT_FORMAT } from '../../../services/groupReports.api.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { toReportLang } from '../../../utils/reportFilename.js';
import { REPORT_FORMAT_OPTIONS } from '../group-activities-tools/reportCatalog.js';
import { readLastReportFormat, writeLastReportFormat } from './reportFormatStorage.js';
import './ReportDownloadControl.css';

const DOWNLOAD__TEXTLABEL = { polish: 'Pobierz', english: 'Download' };
const DOWNLOADING__TEXTLABEL = { polish: 'Pobieranie…', english: 'Downloading…' };
const FORMAT__TEXTLABEL = { polish: 'Format pliku', english: 'File format' };
const DOWNLOADED__TEXTLABEL = { polish: 'Pobrano plik', english: 'Downloaded file' };

/**
 * @param {{
 *   groupId: string | number,
 *   type: string,
 *   reportLabel: string,
 *   defaultFormat?: string,
 *   params?: object,
 *   pdfParams?: object,
 *   nameHints?: object,
 *   ensureSelection?: () => Promise<{ params?: object, nameHints?: object } | null>,
 *   disabled?: boolean,
 *   children?: import('react').ReactNode,
 * }} props
 * `params` are always sent; `pdfParams` (filters) only when the PDF format is selected.
 * `ensureSelection` asks for a stage / participant first; resolving `null` cancels the download.
 * `children` are extra actions (Open, Print) rendered in the same row.
 */
export default function ReportDownloadControl({
  groupId,
  type,
  reportLabel,
  defaultFormat = REPORT_FORMAT.pdf,
  params = {},
  pdfParams = {},
  nameHints = {},
  ensureSelection,
  disabled = false,
  children,
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const { showSuccess, showError } = useToast();
  const selectId = useId();
  const [format, setFormat] = useState(() => readLastReportFormat(defaultFormat));
  const [isBusy, setIsBusy] = useState(false);

  const handleFormatChange = (event) => {
    setFormat(event.target.value);
    writeLastReportFormat(event.target.value);
  };

  const handleDownload = async () => {
    if (isBusy) {
      return;
    }

    const selection = ensureSelection ? await ensureSelection() : {};
    if (!selection) {
      return;
    }

    setIsBusy(true);
    try {
      const result = await downloadReport({
        groupId,
        type,
        format,
        lang: toReportLang(LANGUAGE),
        params: { ...params, ...selection.params, ...(format === REPORT_FORMAT.pdf ? pdfParams : {}) },
        nameHints: { ...nameHints, ...selection.nameHints },
      });
      showSuccess(`${DOWNLOADED__TEXTLABEL[LANGUAGE]}: ${result.filename}`);
    } catch (error) {
      showError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="report-download-control">
      <select
        id={selectId}
        className="report-download-control__select"
        aria-label={`${FORMAT__TEXTLABEL[LANGUAGE]}: ${reportLabel}`}
        value={format}
        disabled={disabled || isBusy}
        onChange={handleFormatChange}
      >
        {REPORT_FORMAT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
      <Button
        type="button"
        variant="primary"
        size="md"
        disabled={disabled || isBusy}
        aria-busy={isBusy}
        aria-label={`${DOWNLOAD__TEXTLABEL[LANGUAGE]}: ${reportLabel}`}
        onClick={handleDownload}
      >
        {isBusy ? <span className="report-download-control__spinner" aria-hidden="true" /> : null}
        {isBusy ? DOWNLOADING__TEXTLABEL[LANGUAGE] : DOWNLOAD__TEXTLABEL[LANGUAGE]}
      </Button>
      {children}
    </div>
  );
}
