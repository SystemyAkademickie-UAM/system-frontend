/**
 * @file ReportFormatModal.jsx
 * @description Modal wyboru formatu pobierania raportu: PDF, CSV i Inne (JSON/XML).
 */

import { useEffect, useRef, useState } from 'react';
import { AssetSvg, Modal } from '../../../components/ui/index.js';
import { SVG_ICONS } from '../../../constants/svgIcons.js';
import { REPORT_FORMAT } from '../../../services/groupReports.api.js';
import { REPORT_TYPE } from '../../../utils/reportFilename.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import './ReportFormatModal.css';

const TITLE__TEXTLABEL = { polish: 'Pobierz raport', english: 'Download report' };
const PDF__TEXTLABEL = { polish: 'PDF', english: 'PDF' };
const CSV__TEXTLABEL = { polish: 'CSV', english: 'CSV' };
const OTHER__TEXTLABEL = { polish: 'Inne', english: 'Other' };
const JSON__TEXTLABEL = { polish: 'JSON', english: 'JSON' };
const XML__TEXTLABEL = { polish: 'XML', english: 'XML' };
const BACK__TEXTLABEL = { polish: 'Wstecz', english: 'Back' };
const ONEFILE__TEXTLABEL = { polish: '1 plik', english: '1 file' };
const ZIPFILES__TEXTLABEL = { polish: 'ZIP · 5 plików', english: 'ZIP · 5 files' };
const DOWNLOADING__TEXTLABEL = { polish: 'Pobieranie…', english: 'Downloading…' };

const VIEW_PRIMARY = 'primary';
const VIEW_OTHER = 'other';

function csvSubtitle(type, language) {
  if (type === REPORT_TYPE.gamification) {
    return ZIPFILES__TEXTLABEL[language];
  }
  return ONEFILE__TEXTLABEL[language];
}

function FormatChoiceButton({
  label,
  subtitle,
  icon,
  format,
  isBusy,
  busyFormat,
  buttonRef,
  language,
  onPick,
}) {
  const isThisBusy = isBusy && busyFormat === format;
  const accessibleName = isThisBusy
    ? `${label}, ${DOWNLOADING__TEXTLABEL[language]}`
    : `${label}, ${subtitle}`;
  return (
    <button
      ref={buttonRef}
      type="button"
      className="report-format-modal__choice"
      aria-label={accessibleName}
      aria-busy={isThisBusy || undefined}
      disabled={isBusy}
      onClick={() => onPick(format)}
    >
      <AssetSvg name={icon} alt="" width={40} height={40} />
      <span className="report-format-modal__choice-label">{label}</span>
      <span className="report-format-modal__choice-subtitle">
        {isThisBusy ? DOWNLOADING__TEXTLABEL[language] : subtitle}
      </span>
      {isThisBusy ? <span className="report-download-control__spinner" aria-hidden="true" /> : null}
    </button>
  );
}

/**
 * @param {{
 *   isOpen: boolean,
 *   onClose: () => void,
 *   reportLabel: string,
 *   type: string,
 *   isBusy: boolean,
 *   busyFormat: string | null,
 *   error: string,
 *   onPickFormat: (format: string) => void,
 * }} props
 */
export default function ReportFormatModal({
  isOpen,
  onClose,
  reportLabel,
  type,
  isBusy,
  busyFormat,
  error,
  onPickFormat,
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const [view, setView] = useState(VIEW_PRIMARY);
  const pdfButtonRef = useRef(null);
  const jsonButtonRef = useRef(null);
  const otherButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setView(VIEW_PRIMARY);
      return undefined;
    }
    const target = view === VIEW_OTHER ? jsonButtonRef.current : pdfButtonRef.current;
    const timer = window.setTimeout(() => {
      target?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen, view]);

  const handleBack = () => {
    setView(VIEW_PRIMARY);
    window.setTimeout(() => {
      otherButtonRef.current?.focus();
    }, 0);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={TITLE__TEXTLABEL[LANGUAGE]}
      subtitle={reportLabel}
      showFooter={false}
      size="lg"
      dismissible={!isBusy}
      className="report-format-modal"
    >
      {error ? (
        <p className="report-format-modal__error" role="alert">{error}</p>
      ) : null}
      {view === VIEW_PRIMARY ? (
        <div className="report-format-modal__choices">
          <FormatChoiceButton
            buttonRef={pdfButtonRef}
            label={PDF__TEXTLABEL[LANGUAGE]}
            subtitle={ONEFILE__TEXTLABEL[LANGUAGE]}
            icon={SVG_ICONS.reports.pdf}
            format={REPORT_FORMAT.pdf}
            isBusy={isBusy}
            busyFormat={busyFormat}
            language={LANGUAGE}
            onPick={onPickFormat}
          />
          <FormatChoiceButton
            label={CSV__TEXTLABEL[LANGUAGE]}
            subtitle={csvSubtitle(type, LANGUAGE)}
            icon={SVG_ICONS.reports.csv}
            format={REPORT_FORMAT.csv}
            isBusy={isBusy}
            busyFormat={busyFormat}
            language={LANGUAGE}
            onPick={onPickFormat}
          />
          <button
            ref={otherButtonRef}
            type="button"
            className="report-format-modal__choice"
            aria-label={`${OTHER__TEXTLABEL[LANGUAGE]}, JSON, XML`}
            disabled={isBusy}
            onClick={() => setView(VIEW_OTHER)}
          >
            <AssetSvg name={SVG_ICONS.reports.other} alt="" width={40} height={40} />
            <span className="report-format-modal__choice-label">{OTHER__TEXTLABEL[LANGUAGE]}</span>
            <span className="report-format-modal__choice-subtitle">JSON, XML</span>
          </button>
        </div>
      ) : (
        <div className="report-format-modal__other">
          <button
            type="button"
            className="report-format-modal__back"
            disabled={isBusy}
            onClick={handleBack}
          >
            <AssetSvg name={SVG_ICONS.controls.chevronLeft} alt="" width={20} height={20} />
            {BACK__TEXTLABEL[LANGUAGE]}
          </button>
          <div className="report-format-modal__choices">
            <FormatChoiceButton
              buttonRef={jsonButtonRef}
              label={JSON__TEXTLABEL[LANGUAGE]}
              subtitle={ONEFILE__TEXTLABEL[LANGUAGE]}
              icon={SVG_ICONS.reports.json}
              format={REPORT_FORMAT.json}
              isBusy={isBusy}
              busyFormat={busyFormat}
              language={LANGUAGE}
              onPick={onPickFormat}
            />
            <FormatChoiceButton
              label={XML__TEXTLABEL[LANGUAGE]}
              subtitle={ONEFILE__TEXTLABEL[LANGUAGE]}
              icon={SVG_ICONS.reports.xml}
              format={REPORT_FORMAT.xml}
              isBusy={isBusy}
              busyFormat={busyFormat}
              language={LANGUAGE}
              onPick={onPickFormat}
            />
          </div>
        </div>
      )}
    </Modal>
  );
}
