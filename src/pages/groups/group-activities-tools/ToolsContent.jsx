/**
 * @file ToolsContent.jsx
 * @description Główny komponent widoku strony dla obszaru ToolsContent.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getApiBaseUrl } from '../../../constants/api.constants.js';
import { getOrCreateBrowserId } from '../../../auth/browserIdStorage.js';
import { Button, Divider, useToast } from '../../../components/ui/index.js';
import { SHOW_ACTIVITIES_SUMMARY_CREATOR } from '../../../constants/featureFlags.js';
import { fetchReportPdfBlob } from '../../../services/groupReports.api.js';
import { printReportPdfBlob } from '../../../services/printReportPdf.js';
import { fetchGroupStudents } from '../../../services/students.api.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { toReportLang } from '../../../utils/reportFilename.js';
import ReportDownloadControl from '../group-report/ReportDownloadControl.jsx';
import ReportSelectModal from './modals/ReportSelectModal.jsx';
import { REPORT_CATALOG, REPORT_PARAM } from './reportCatalog.js';
import { formatReportParticipantLabel } from './reportParticipantLabel.js';
import '../group-settings/GroupSettingsForm.css';
import './ToolsContent.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const NOSTAGES__TEXTLABEL = {
  polish: 'Brak etapów w tej grupie.',
  english: 'No stages in this group.',
};

const NOPARTICIPANTS__TEXTLABEL = {
  polish: 'Grupa jest pusta.',
  english: 'No participants in this group.',
};

const REPORTSTITLE__TEXTLABEL = {
  polish: 'Raporty',
  english: 'Reports',
};

const PRINTREPORT__TEXTLABEL = {
  polish: 'Drukuj',
  english: 'Print',
};

const PRINTPREPARING__TEXTLABEL = {
  polish: 'Przygotowywanie wydruku…',
  english: 'Preparing print…',
};

const PRINTFALLBACKDOWNLOAD__TEXTLABEL = {
  polish: 'Nie udało się otworzyć okna drukowania. Plik PDF został pobrany.',
  english: 'The print dialog could not be opened. The PDF file was downloaded.',
};

const SUMMARYCREATORTITLE__TEXTLABEL = {
  polish: 'Kreator podsumowania',
  english: 'Summary Creator',
};

const SUMMARYCREATORHINT__TEXTLABEL = {
  polish: 'Prosimy o zaznaczenie elementów, których podsumowanie zostanie wygenerowane.',
  english: 'Please select the elements which summary shall be generated.',
};

const GENERATESUMMARYBUTTON__TEXTLABEL = {
  polish: 'Wygeneruj podsumowanie',
  english: 'Generate Summary',
};

const STAGEMODALTITLE__TEXTLABEL = {
  polish: 'Wybierz etap',
  english: 'Select Stage',
};

const STAGEMODALSUBTITLE__TEXTLABEL = {
  polish: 'Raport obejmie wszystkie osoby w grupie i aktywności z wybranego etapu.',
  english: 'Report will include all participants and activities from the selected stage.',
};

const STAGEMODALSEARCH__TEXTLABEL = {
  polish: 'Szukaj etapu...',
  english: 'Search stage...',
};

const PARTICIPANTTITLE__TEXTLABEL = {
  polish: 'Wybierz osobę',
  english: 'Select Participant',
};

const PARTICIPANTSUBTITLE__TEXTLABEL = {
  polish: 'Raport obejmie postęp wybranej osoby we wszystkich etapach.',
  english: 'Report will include the progress of the selected participant in all stages.',
};

const PARTICIPANTMODALSEARCH__TEXTLABEL = {
  polish: 'Szukaj osoby...',
  english: 'Search participant...',
};

async function fetchStagesForGroup(groupId) {
  const base = getApiBaseUrl();
  const browserid = getOrCreateBrowserId();

const response = await fetch(`${base}/stages`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Browser-ID': browserid,
    },
    body: JSON.stringify({
      method: 'retrieve',
      groupId: Number(groupId),
    }),
  });

  const responseText = await response.text();
  let data;

  try {
    data = JSON.parse(responseText);
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.message || `Błąd HTTP ${response.status}`);
  }

  return (data?.stages ?? []).map((stage) => ({
    id: stage.id,
    name: stage.name,
  }));
}

// === GŁÓWNY KOMPONENT WIDOKU ===
export default function ToolsContent() {
  const { groupId } = useParams();
  const { showError, showInfo } = useToast();
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const [errorMessage, setErrorMessage] = useState('');
  const [stages, setStages] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [activeModal, setActiveModal] = useState(null);
  const [printingType, setPrintingType] = useState(null);
  const selectionResolverRef = useRef(null);

  const loadPageData = useCallback(async () => {
    if (!groupId) {
      setStages([]);
      setParticipants([]);
      setIsLoadingData(false);
      return;
    }

    setIsLoadingData(true);
    setErrorMessage('');

    try {
      const [nextStages, nextParticipants] = await Promise.all([
        fetchStagesForGroup(groupId),
        fetchGroupStudents(groupId),
      ]);
      setStages(nextStages);
      setParticipants(nextParticipants);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setErrorMessage(message);
      showError(message);
    } finally {
      setIsLoadingData(false);
    }
  }, [groupId, showError]);

  useEffect(() => {
    loadPageData();
  }, [loadPageData]);

  const stageItems = useMemo(
    () => stages.map((stage) => ({ id: stage.id, label: stage.name })),
    [stages],
  );

  const participantItems = useMemo(
    () => participants.map((student) => ({
      id: student.accountId,
      label: formatReportParticipantLabel(student),
    })),
    [participants],
  );

  /** Opens the stage / participant picker; resolves with the chosen parameters or `null` when cancelled. */
  const requestSelection = useCallback((kind) => {
    const isStage = kind === REPORT_PARAM.stage;
    if ((isStage ? stages : participants).length === 0) {
      const message = isStage ? NOSTAGES__TEXTLABEL[LANGUAGE] : NOPARTICIPANTS__TEXTLABEL[LANGUAGE];
      setErrorMessage(message);
      showError(message);
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      selectionResolverRef.current = resolve;
      setActiveModal(kind);
    });
  }, [LANGUAGE, participants, showError, stages]);

  const settleSelection = useCallback((selection) => {
    selectionResolverRef.current?.(selection);
    selectionResolverRef.current = null;
    setActiveModal(null);
  }, []);

  const handleStageConfirm = useCallback((stageId) => {
    const stage = stages.find((candidate) => candidate.id === stageId);
    settleSelection({ params: { stageId }, nameHints: { stageName: stage?.name } });
  }, [settleSelection, stages]);

  const handleParticipantConfirm = useCallback((accountId) => {
    const participant = participants.find((candidate) => candidate.accountId === accountId);
    settleSelection({
      params: { accountId },
      nameHints: { nickname: participant?.nickname, surname: participant?.surname },
    });
  }, [participants, settleSelection]);

  const handleModalClose = useCallback(() => settleSelection(null), [settleSelection]);

  const handlePrint = useCallback(async (report) => {
    if (printingType !== null) {
      return;
    }
    const selection = report.param ? await requestSelection(report.param) : { params: {}, nameHints: {} };
    if (!selection) {
      return;
    }
    setPrintingType(report.id);
    try {
      const { blob, filename } = await fetchReportPdfBlob({
        groupId,
        type: report.id,
        lang: toReportLang(LANGUAGE),
        params: selection.params ?? {},
        nameHints: selection.nameHints ?? {},
      });
      const printResult = await printReportPdfBlob(blob, filename);
      if (printResult === 'download') {
        showInfo(PRINTFALLBACKDOWNLOAD__TEXTLABEL[LANGUAGE]);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setErrorMessage(message);
      showError(message);
    } finally {
      setPrintingType(null);
    }
  }, [LANGUAGE, groupId, printingType, requestSelection, showError, showInfo]);

// === RENDEROWANIE WIDOKU ===
  return (
    <div className="activities-tools-page__body">
      {errorMessage ? (
        <p className="group-settings-form__error" role="alert">{errorMessage}</p>
      ) : null}

      <div className="group-settings-form group-settings-form--drive-layout">
        <section className="group-settings-form__panel" aria-labelledby="activities-tools-reports-title">
          <h2 id="activities-tools-reports-title" className="group-settings-form__panel-title">
            {REPORTSTITLE__TEXTLABEL[LANGUAGE]}
          </h2>
          <ul className="activities-tools-page__report-list">
            {REPORT_CATALOG.map((report) => (
              <li key={report.id} className="activities-tools-page__report" data-report-type={report.id}>
                <div className="activities-tools-page__report-info">
                  <h3 className="activities-tools-page__report-title">{report.label[LANGUAGE]}</h3>
                  <p className="group-settings-form__hint">{report.hint[LANGUAGE]}</p>
                </div>
                <ReportDownloadControl
                  groupId={groupId}
                  type={report.id}
                  reportLabel={report.label[LANGUAGE]}
                  disabled={report.param !== null && isLoadingData}
                  ensureSelection={report.param ? () => requestSelection(report.param) : undefined}
                >
                  {report.canPrint ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      disabled={printingType === report.id || (report.param !== null && isLoadingData)}
                      aria-busy={printingType === report.id || undefined}
                      aria-label={`${PRINTREPORT__TEXTLABEL[LANGUAGE]}: ${report.label[LANGUAGE]}`}
                      onClick={() => handlePrint(report)}
                    >
                      {printingType === report.id
                        ? PRINTPREPARING__TEXTLABEL[LANGUAGE]
                        : PRINTREPORT__TEXTLABEL[LANGUAGE]}
                    </Button>
                  ) : null}
                </ReportDownloadControl>
              </li>
            ))}
          </ul>
        </section>

        {SHOW_ACTIVITIES_SUMMARY_CREATOR ? (
          <>
            <Divider />
            <section className="group-settings-form__panel" aria-labelledby="activities-tools-summary-title">
              <h2 id="activities-tools-summary-title" className="group-settings-form__panel-title">{SUMMARYCREATORTITLE__TEXTLABEL[LANGUAGE]}</h2>
              <p className="group-settings-form__hint">
                {SUMMARYCREATORHINT__TEXTLABEL[LANGUAGE]}
              </p>

              {stages.map((stage) => (
                <label
                  key={`checkbox${stage.id}`}
                  className="activities-tools-page__checkbox-row"
                  htmlFor={`checkbox-${stage.id}`}
                >
                  <input type="checkbox" id={`checkbox-${stage.id}`} className="activities-tools-page__checkbox" />
                  <span>{stage.name}</span>
                </label>
              ))}

              <div className="group-settings-form__footer">
                <Button type="button" variant="primary" size="md">
                  {GENERATESUMMARYBUTTON__TEXTLABEL[LANGUAGE]}
                </Button>
              </div>
            </section>
          </>
        ) : null}
      </div>

      <ReportSelectModal
        isOpen={activeModal === REPORT_PARAM.stage}
        title={STAGEMODALTITLE__TEXTLABEL[LANGUAGE]}
        subtitle={STAGEMODALSUBTITLE__TEXTLABEL[LANGUAGE]}
        items={stageItems}
        onClose={handleModalClose}
        onConfirm={handleStageConfirm}
        searchPlaceholder={STAGEMODALSEARCH__TEXTLABEL[LANGUAGE]}
        emptyMessage={NOSTAGES__TEXTLABEL[LANGUAGE]}
      />

      <ReportSelectModal
        isOpen={activeModal === REPORT_PARAM.participant}
        title={PARTICIPANTTITLE__TEXTLABEL[LANGUAGE]}
        subtitle={PARTICIPANTSUBTITLE__TEXTLABEL[LANGUAGE]}
        items={participantItems}
        onClose={handleModalClose}
        onConfirm={handleParticipantConfirm}
        searchPlaceholder={PARTICIPANTMODALSEARCH__TEXTLABEL[LANGUAGE]}
        emptyMessage={NOPARTICIPANTS__TEXTLABEL[LANGUAGE]}
      />
    </div>
  );
}
