/**
 * @file GroupReportContent.jsx
 * @description Strona raportu całej grupy (gamifikacja): nagłówek, KPI, filtry oraz zakładki Uczestnicy / Aktywności / Sklep.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import SectionPageLayout from '../../../components/layout/sectionPage/SectionPageLayout.jsx';
import { Button, LoadingSpinner } from '../../../components/ui/index.js';
import useGroupSubNav from '../../../navigation/useGroupSubNav.js';
import { fetchGamificationReport } from '../../../services/groupGamificationReport.api.js';
import { fetchGroupStatistics } from '../../../services/groupStatistics.api.js';
import { REPORT_PRINT_QUERY_KEY, REPORT_PRINT_QUERY_VALUE, REPORT_TAB_QUERY_KEY } from '../group-activities-tools/reportCatalog.js';
import { REPORT_TYPE, buildReportFilename, toReportLang } from '../../../utils/reportFilename.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import '../../../components/page/PageUnavailable.css';
import '../group-settings/GroupSettingsForm.css';
import '../group-statistics/GroupStatisticsContent.css';
import GroupReportActivitiesTab from './GroupReportActivitiesTab.jsx';
import GroupReportFilters from './GroupReportFilters.jsx';
import GroupReportKpis from './GroupReportKpis.jsx';
import GroupReportPrintView from './GroupReportPrintView.jsx';
import ReportDownloadControl from './ReportDownloadControl.jsx';
import GroupReportShopTab from './GroupReportShopTab.jsx';
import GroupReportStudentModal from './GroupReportStudentModal.jsx';
import GroupReportStudentsTab from './GroupReportStudentsTab.jsx';
import { HTTP_FORBIDDEN_STATUS, REPORT_TAB } from './groupReportConstants.js';
import { buildKpis, filterStudents, formatReportDateTime, listRanks, listStages } from './groupReportModel.js';
import useGroupReportPrint from './useGroupReportPrint.js';
import useGroupShopReport from './useGroupShopReport.js';
import './GroupReportContent.css';

const PAGETITLE__TEXTLABEL = { polish: 'Raport grupy', english: 'Group report' };
const GENERATED__TEXTLABEL = { polish: 'Wygenerowano', english: 'Generated' };
const BACK__TEXTLABEL = { polish: '← Raporty', english: '← Reports' };
const REFRESH__TEXTLABEL = { polish: 'Odśwież', english: 'Refresh' };
const REFRESHING__TEXTLABEL = { polish: 'Odświeżanie…', english: 'Refreshing…' };
const FILTERSHINT__TEXTLABEL = {
  polish: 'Filtry wpływają na widok, wydruk i PDF z tej strony. Eksport CSV/JSON/XML obejmuje całą grupę.',
  english: 'Filters affect the on-screen view, the print and the PDF from this page. CSV/JSON/XML exports cover the whole group.',
};
const PRINT__TEXTLABEL = { polish: 'Drukuj / zapisz jako PDF', english: 'Print / save as PDF' };
const PRINTHINT__TEXTLABEL = {
  polish: 'W oknie drukowania wybierz orientację poziomą; pełny raport zalecamy pobrać jako PDF.',
  english: 'Choose landscape in the print dialog; downloading the PDF is recommended for the full report.',
};
const LOADING__TEXTLABEL = { polish: 'Wczytywanie raportu grupy…', english: 'Loading the group report…' };
const RETRY__TEXTLABEL = { polish: 'Spróbuj ponownie', english: 'Retry' };
const ERRORFALLBACK__TEXTLABEL = { polish: 'Nie udało się pobrać raportu grupy.', english: 'Failed to load the group report.' };
const FORBIDDEN__TEXTLABEL = {
  polish: 'Nie masz uprawnień do raportu tej grupy. Raport jest dostępny dla prowadzącego grupę oraz administratorów.',
  english: 'You do not have access to this group report. It is available to the group lecturer and administrators.',
};
const EMPTYGROUP__TEXTLABEL = { polish: 'Brak uczestników', english: 'No participants' };
const EMPTYGROUPHINT__TEXTLABEL = { polish: 'Raport pojawi się, gdy ktoś dołączy do grupy.', english: 'The report will appear once someone joins the group.' };
const TABSARIA__TEXTLABEL = { polish: 'Sekcje raportu', english: 'Report sections' };
const TABSTUDENTS__TEXTLABEL = { polish: 'Uczestnicy', english: 'Participants' };
const TABACTIVITIES__TEXTLABEL = { polish: 'Aktywności', english: 'Activities' };
const TABSHOP__TEXTLABEL = { polish: 'Sklep', english: 'Shop' };

const INITIAL_FILTERS = Object.freeze({ query: '', rankId: '', stageId: '', onlyIncomplete: false });
const INITIAL_LOAD_STATE = Object.freeze({ report: null, isLoading: true, isRefreshing: false, error: '', httpStatus: 0 });
const INITIAL_PRINT_STATS = Object.freeze({ stats: null, error: '', isLoading: true });
const TAB_ORDER = [REPORT_TAB.students, REPORT_TAB.activities, REPORT_TAB.shop];
const FILE_EXTENSION_PATTERN = /\.[^.]+$/;
const PRINT_TITLE_EXTENSION = 'pdf';

function GroupReportBody() {
  const { groupId } = useParams();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);

  const [loadState, setLoadState] = useState(INITIAL_LOAD_STATE);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [activeTab, setActiveTab] = useState(() => (
    searchParams.get(REPORT_TAB_QUERY_KEY) === REPORT_TAB.shop ? REPORT_TAB.shop : REPORT_TAB.students
  ));
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [showPurchaseLog, setShowPurchaseLog] = useState(false);
  const [isPrintRequested, setIsPrintRequested] = useState(() => (
    searchParams.get(REPORT_PRINT_QUERY_KEY) === REPORT_PRINT_QUERY_VALUE
  ));
  const [printStats, setPrintStats] = useState(INITIAL_PRINT_STATS);

  const { report } = loadState;
  const shop = useGroupShopReport(groupId, { enabled: report !== null, detail: showPurchaseLog });
  const printTitle = report
    ? buildReportFilename({
      lang: toReportLang(LANGUAGE),
      type: REPORT_TYPE.gamification,
      groupName: report.group.name,
      groupId: report.group.id,
      generatedAt: report.generatedAt,
      extension: PRINT_TITLE_EXTENSION,
    }).replace(FILE_EXTENSION_PATTERN, '')
    : '';
  const { isPrinting, print } = useGroupReportPrint(printTitle);
  const isShopSettled = shop.report !== null || shop.error !== '';
  const isStatsSettled = !printStats.isLoading;

  const loadReport = useCallback(async () => {
    setLoadState((previous) => ({
      ...previous,
      isLoading: previous.report === null,
      isRefreshing: previous.report !== null,
      error: '',
    }));

    const result = await fetchGamificationReport(groupId);
    if (!result.ok) {
      setLoadState((previous) => ({
        ...previous,
        isLoading: false,
        isRefreshing: false,
        error: result.error || ERRORFALLBACK__TEXTLABEL[LANGUAGE],
        httpStatus: result.status,
      }));
      return;
    }
    setLoadState({ report: result.report, isLoading: false, isRefreshing: false, error: '', httpStatus: result.status });
  }, [groupId, LANGUAGE]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  useEffect(() => {
    if (!report) {
      return undefined;
    }
    let cancelled = false;
    setPrintStats({ stats: null, error: '', isLoading: true });
    fetchGroupStatistics(groupId).then((result) => {
      if (cancelled) {
        return;
      }
      if (result.ok) {
        setPrintStats({ stats: result.stats, error: '', isLoading: false });
        return;
      }
      setPrintStats({ stats: null, error: result.error || '', isLoading: false });
    }).catch(() => {
      if (cancelled) {
        return;
      }
      setPrintStats({ stats: null, error: '', isLoading: false });
    });
    return () => {
      cancelled = true;
    };
  }, [groupId, report]);

  // `?print=1` (hub → Print): print once the report, shop and statistics have settled, then drop the flag from the URL.
  useEffect(() => {
    if (!isPrintRequested || !report || !isShopSettled || !isStatsSettled) {
      return undefined;
    }
    const timer = setTimeout(() => {
      setIsPrintRequested(false);
      setSearchParams((previous) => {
        const next = new URLSearchParams(previous);
        next.delete(REPORT_PRINT_QUERY_KEY);
        return next;
      }, { replace: true });
      print();
    }, 0);
    return () => clearTimeout(timer);
  }, [isPrintRequested, report, isShopSettled, isStatsSettled, print, setSearchParams]);

  const kpis = useMemo(() => buildKpis(report), [report]);
  const ranks = useMemo(() => listRanks(report), [report]);
  const stages = useMemo(() => listStages(report), [report]);
  const filteredStudents = useMemo(() => filterStudents(report, filters), [report, filters]);
  const pdfFilterParams = useMemo(() => ({
    rankId: filters.rankId,
    stageId: filters.stageId,
    onlyIncomplete: filters.onlyIncomplete,
    q: filters.query.trim(),
  }), [filters]);
  const selectedStudent = useMemo(
    () => report?.students.find((student) => student.accountId === selectedAccountId) ?? null,
    [report, selectedAccountId],
  );

  const handleFilterChange = (patch) => setFilters((previous) => ({ ...previous, ...patch }));
  const handleFiltersReset = () => setFilters(INITIAL_FILTERS);
  const handleOpenStudent = useCallback((student) => setSelectedAccountId(student.accountId), []);
  const handleCloseStudent = () => setSelectedAccountId(null);

  const handleRefresh = () => {
    loadReport();
    shop.load();
  };

  const handlePrint = () => {
    if (!isShopSettled || !isStatsSettled) {
      setIsPrintRequested(true);
      return;
    }
    print();
  };

  const handleTabKeyDown = (event) => {
    const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!offset) {
      return;
    }
    event.preventDefault();
    const nextIndex = (TAB_ORDER.indexOf(activeTab) + offset + TAB_ORDER.length) % TAB_ORDER.length;
    setActiveTab(TAB_ORDER[nextIndex]);
  };

  if (loadState.isLoading) {
    return (
      <div className="group-stats__state-box" role="status">
        <LoadingSpinner size="md" />
        <p className="group-stats__state-text">{LOADING__TEXTLABEL[LANGUAGE]}</p>
      </div>
    );
  }

  if (!report) {
    const isForbidden = loadState.httpStatus === HTTP_FORBIDDEN_STATUS;
    return (
      <div className="group-stats__error-box" role="alert">
        <p className="group-stats__error-text">{isForbidden ? FORBIDDEN__TEXTLABEL[LANGUAGE] : loadState.error}</p>
        {isForbidden ? null : (
          <Button type="button" variant="secondary" size="md" onClick={loadReport}>{RETRY__TEXTLABEL[LANGUAGE]}</Button>
        )}
      </div>
    );
  }

  const toolsPath = location.pathname.replace(/\/report\/?$/, '');
  const tabLabels = {
    [REPORT_TAB.students]: TABSTUDENTS__TEXTLABEL[LANGUAGE],
    [REPORT_TAB.activities]: TABACTIVITIES__TEXTLABEL[LANGUAGE],
    [REPORT_TAB.shop]: TABSHOP__TEXTLABEL[LANGUAGE],
  };

  return (
    <>
      <div className="group-report group-report__screen">
        <header className="group-report__header">
          <div className="group-report__heading">
            <h2 className="group-report__title">{PAGETITLE__TEXTLABEL[LANGUAGE]}: {report.group.name}</h2>
            <p className="group-report__generated">
              {GENERATED__TEXTLABEL[LANGUAGE]}: {formatReportDateTime(report.generatedAt, LANGUAGE)}
            </p>
          </div>
          <div className="group-report__actions">
            <Button to={toolsPath} variant="ghost" size="md">{BACK__TEXTLABEL[LANGUAGE]}</Button>
            <Button type="button" variant="secondary" size="md" onClick={handleRefresh} disabled={loadState.isRefreshing}>
              {loadState.isRefreshing ? REFRESHING__TEXTLABEL[LANGUAGE] : REFRESH__TEXTLABEL[LANGUAGE]}
            </Button>
            <ReportDownloadControl
              groupId={groupId}
              type={REPORT_TYPE.gamification}
              reportLabel={PAGETITLE__TEXTLABEL[LANGUAGE]}
              pdfParams={pdfFilterParams}
              nameHints={{ groupName: report.group.name }}
            />
            <div className="group-report__print">
              <Button type="button" variant="secondary" size="md" onClick={handlePrint}>
                {PRINT__TEXTLABEL[LANGUAGE]}
              </Button>
              <span className="group-report__print-hint">{PRINTHINT__TEXTLABEL[LANGUAGE]}</span>
            </div>
          </div>
        </header>

        {loadState.error ? (
          <div className="group-stats__error-box" role="alert">
            <p className="group-stats__error-text">{loadState.error}</p>
            <Button type="button" variant="secondary" size="md" onClick={loadReport}>{RETRY__TEXTLABEL[LANGUAGE]}</Button>
          </div>
        ) : null}

        <GroupReportKpis kpis={kpis} currencyEmoji={report.group.currencyEmoji} livesLabel={report.group.livesLabel} />

        {report.students.length === 0 ? (
          <div className="group-stats__state-box">
            <p className="group-stats__state-text">
              <strong>{EMPTYGROUP__TEXTLABEL[LANGUAGE]}</strong>
              {' '}
              {EMPTYGROUPHINT__TEXTLABEL[LANGUAGE]}
            </p>
          </div>
        ) : (
          <>
            <div className="group-report__filters-block">
              <p className="group-report__download-hint">{FILTERSHINT__TEXTLABEL[LANGUAGE]}</p>
              <GroupReportFilters
                filters={filters}
                onChange={handleFilterChange}
                onReset={handleFiltersReset}
                ranks={ranks}
                stages={stages}
              />
            </div>

            <div className="group-report__tabs" role="tablist" aria-label={TABSARIA__TEXTLABEL[LANGUAGE]} onKeyDown={handleTabKeyDown}>
              {TAB_ORDER.map((tabId) => (
                <button
                  key={tabId}
                  type="button"
                  role="tab"
                  id={`group-report-tab-${tabId}`}
                  aria-selected={activeTab === tabId}
                  aria-controls={`group-report-panel-${tabId}`}
                  tabIndex={activeTab === tabId ? 0 : -1}
                  className={`group-report__tab${activeTab === tabId ? ' group-report__tab--active' : ''}`}
                  onClick={() => setActiveTab(tabId)}
                >
                  {tabLabels[tabId]}
                </button>
              ))}
            </div>

            <div
              role="tabpanel"
              id={`group-report-panel-${activeTab}`}
              aria-labelledby={`group-report-tab-${activeTab}`}
              className="group-report__panel"
            >
              {activeTab === REPORT_TAB.students ? (
                <GroupReportStudentsTab
                  students={filteredStudents}
                  group={report.group}
                  onOpenStudent={handleOpenStudent}
                />
              ) : null}
              {activeTab === REPORT_TAB.activities ? (
                <GroupReportActivitiesTab
                  report={report}
                  students={filteredStudents}
                  stageId={filters.stageId}
                />
              ) : null}
              {activeTab === REPORT_TAB.shop ? (
                <GroupReportShopTab
                  shop={shop}
                  currencyEmoji={report.group.currencyEmoji}
                  groupId={groupId}
                  groupName={report.group.name}
                  showPurchaseLog={showPurchaseLog}
                  onShowPurchaseLogChange={setShowPurchaseLog}
                />
              ) : null}
            </div>

            <GroupReportStudentModal
              isOpen={selectedStudent !== null}
              student={selectedStudent}
              report={report}
              onClose={handleCloseStudent}
            />
          </>
        )}
      </div>
      {isPrinting ? (
        <GroupReportPrintView
          report={report}
          kpis={kpis}
          students={filteredStudents}
          filters={filters}
          ranks={ranks}
          stages={stages}
          shop={shop}
          showPurchaseLog={showPurchaseLog}
          statistics={printStats}
        />
      ) : null}
    </>
  );
}

export default function GroupReportContent() {
  const { groupId } = useParams();
  const nav = useGroupSubNav('group-activities');

  return (
    <SectionPageLayout
      className="page-unavailable group-settings-page group-report-page"
      title={nav.sectionTitle}
      subNavItems={nav.items}
      subNavAriaLabel={nav.ariaLabel}
    >
      <GroupReportBody key={groupId} />
    </SectionPageLayout>
  );
}
