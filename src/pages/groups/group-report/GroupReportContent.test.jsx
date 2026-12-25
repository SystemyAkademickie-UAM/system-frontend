import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/groupGamificationReport.api.js', () => ({
  fetchGamificationReport: vi.fn(),
  fetchShopReport: vi.fn(),
}));

vi.mock('../../../navigation/useGroupSubNav.js', () => ({
  default: () => ({ sectionTitle: 'Aktywności', ariaLabel: 'Nawigacja podstrony', items: [] }),
}));

vi.mock('../../../services/groupReports.api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  downloadReport: vi.fn(),
}));

vi.mock('../../../services/groupStatistics.api.js', () => ({
  fetchGroupStatistics: vi.fn(),
}));

import { ToastProvider } from '../../../components/ui/Toast/Toast.jsx';
import { fetchGamificationReport, fetchShopReport } from '../../../services/groupGamificationReport.api.js';
import { downloadReport } from '../../../services/groupReports.api.js';
import { fetchGroupStatistics } from '../../../services/groupStatistics.api.js';
import GroupReportContent from './GroupReportContent.jsx';
import {
  buildGamificationReportFixture,
  buildLargeGamificationReportFixture,
  buildShopPurchaseLogFixture,
  buildShopReportFixture,
} from './groupReportFixture.js';

const GROUP_ID = '100001';
const LARGE_GROUP_SIZE = 200;
const ORIGINAL_TITLE = 'MyAcademyQuest';
const PRINT_TITLE = 'raport-grupa-grupa-testowa-2026-12-10';
const PRINTING_CLASS = 'is-printing-group-report';
const STUDENTS_PAGE_SIZE = 25;

describe('GroupReportContent', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    fetchGamificationReport.mockResolvedValue({ ok: true, status: 200, report: buildGamificationReportFixture() });
    fetchShopReport.mockResolvedValue({ ok: true, status: 200, report: buildShopReportFixture() });
    fetchGroupStatistics.mockResolvedValue({
      ok: true,
      status: 200,
      stats: {
        members: { enrolledStudents: 3, activeLast7Days: 1, activeLast30Days: 3, postsPublished: 0 },
        currency: { totalEarned: 9, totalCurrentBalance: 3, totalSpent: 0 },
        badges: { totalEarned: 2, byTier: [] },
        shop: { totalPurchased: 1 },
        activities: { stageBreakdown: [] },
        ranks: { distribution: [] },
        lives: { averageLives: 2, studentsWithZeroLives: 0 },
      },
    });
    window.localStorage.clear();
    document.title = ORIGINAL_TITLE;
    downloadReport.mockResolvedValue({ filename: 'raport-grupa-grupa-testowa-2026-12-10.pdf' });
    window.print = vi.fn();
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderPage(search = '') {
    await act(async () => {
      root.render(
        createElement(
          MemoryRouter,
          { initialEntries: [`/groups/${GROUP_ID}/activities/tools/report${search}`] },
          createElement(
            ToastProvider,
            null,
            createElement(
              Routes,
              null,
              createElement(Route, {
                path: '/groups/:groupId/activities/tools/report',
                element: createElement(GroupReportContent),
              }),
            ),
          ),
        ),
      );
    });
  }

  const rows = () => [...container.querySelectorAll('.group-report__row')];
  const rowByName = (name) => rows().find((row) => row.querySelector('.group-report__name-btn')?.textContent === name);
  const rowNames = () => rows().map((row) => row.querySelector('.group-report__name-btn')?.textContent);
  const kpi = (id) => container.querySelector(`[data-testid="kpi-${id}"]`)?.textContent ?? '';
  const columnHeaders = () => [...container.querySelectorAll('.data-table-header-bar th')].map((header) => header.textContent);

  function findButton(label) {
    return [...document.body.querySelectorAll('button, a')].find((element) => element.textContent.trim() === label);
  }

  async function click(element) {
    await act(async () => {
      element.click();
    });
  }

  async function setValue(element, value) {
    const prototype = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
    await act(async () => {
      setter.call(element, value);
      element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
    });
  }

  const searchInput = () => container.querySelector('input[type="search"]');
  const selectByLabel = (label) => {
    const labelElement = [...container.querySelectorAll('label')].find((element) => element.textContent === label);
    return container.querySelector(`[id="${labelElement.htmlFor}"]`);
  };

  it('shows a loading state before the report resolves', async () => {
    fetchGamificationReport.mockReturnValue(new Promise(() => {}));
    await renderPage();
    expect(container.querySelector('[role="status"]')?.textContent).toContain('Wczytywanie raportu grupy');
  });

  it('renders the header, KPIs and one row per student', async () => {
    await renderPage();

    expect(fetchGamificationReport).toHaveBeenCalledWith(GROUP_ID);
    expect(container.textContent).toContain('Raport grupy: Grupa testowa');
    expect(container.textContent).toContain('Wygenerowano:');
    expect(kpi('students')).toContain('3');
    expect(kpi('completion')).toContain('56%');
    expect(kpi('earned')).toContain('70');
    expect(kpi('lives-lost')).toContain('1');
    expect(kpi('badges')).toContain('3');
    expect(rowNames()).toEqual(['Anna Kowalska', 'Bez Statystyk', 'Łukasz Żółć']);
    expect(rowByName('Łukasz Żółć').textContent).toContain('Ekspert');
    expect(rowByName('Bez Statystyk').textContent).toContain('Bez rangi');
  });

  it('hides the lives column and KPIs when lives are disabled', async () => {
    const base = buildGamificationReportFixture();
    fetchGamificationReport.mockResolvedValue({
      ok: true,
      status: 200,
      report: { ...base, group: { ...base.group, livesEnabled: false } },
    });
    await renderPage();

    expect(columnHeaders().some((header) => header.includes('Życia'))).toBe(false);
    expect(kpi('lives-lost')).toBe('');
  });

  it('shows the lives column when lives are enabled', async () => {
    await renderPage();

    expect(columnHeaders().some((header) => header.includes('Życia'))).toBe(true);
    expect(rowByName('Łukasz Żółć').textContent).toContain('2 (-1)');
  });

  it('filters rows by search (case and diacritics insensitive), rank and incomplete toggle', async () => {
    await renderPage();

    await setValue(searchInput(), 'ZOLC');
    expect(rowNames()).toEqual(['Łukasz Żółć']);

    await setValue(searchInput(), '');
    await setValue(selectByLabel('Ranga'), '1');
    expect(rowNames()).toEqual(['Anna Kowalska']);

    await setValue(selectByLabel('Ranga'), '');
    await click(container.querySelector('#group-report-only-incomplete'));
    expect(rowNames()).toEqual(['Bez Statystyk', 'Łukasz Żółć']);

    await click(findButton('Resetuj filtry'));
    expect(rows()).toHaveLength(3);
  });

  it('sorts by a column header', async () => {
    await renderPage();

    await click(container.querySelector('button[aria-label="Sortuj po Aktywności"]'));
    expect(rowNames()).toEqual(['Bez Statystyk', 'Łukasz Żółć', 'Anna Kowalska']);

    await click(container.querySelector('button[aria-label^="Sortuj po Aktywności"]'));
    expect(rowNames()).toEqual(['Anna Kowalska', 'Łukasz Żółć', 'Bez Statystyk']);
  });

  it('paginates a 200-student group', async () => {
    fetchGamificationReport.mockResolvedValue({
      ok: true,
      status: 200,
      report: buildLargeGamificationReportFixture(LARGE_GROUP_SIZE),
    });
    await renderPage();

    expect(rows()).toHaveLength(STUDENTS_PAGE_SIZE);
    expect(kpi('students')).toContain(String(LARGE_GROUP_SIZE));
  });

  it('switches to the activity matrix, limited by the stage filter, with hidden marker and footer', async () => {
    await renderPage();

    await click(findButton('Aktywności'));
    const matrix = container.querySelector('.group-report__matrix');
    expect(matrix.querySelectorAll('thead th[scope="col"]')).toHaveLength(4);
    expect(matrix.textContent).toContain('ukryta');
    expect(matrix.querySelectorAll('tbody tr')).toHaveLength(3);
    expect([...matrix.querySelectorAll('tfoot td')].map((cell) => cell.textContent)).toEqual(['67%', '67%', '33%']);
    expect(matrix.querySelector('tbody tr td').textContent).toBe('✓');

    await setValue(selectByLabel('Etap'), '1');
    expect(container.querySelectorAll('.group-report__matrix thead th[scope="col"]')).toHaveLength(3);
    expect(container.querySelector('.group-report__matrix').textContent).not.toContain('ukryta');
  });

  it('shows empty-state texts for a group without activities', async () => {
    fetchGamificationReport.mockResolvedValue({
      ok: true,
      status: 200,
      report: buildGamificationReportFixture({ activities: [] }),
    });
    await renderPage();

    await click(findButton('Aktywności'));
    expect(container.textContent).toContain('Brak aktywności w tej grupie');
  });

  it('opens the student modal on row click with activities, secret badge and history', async () => {
    await renderPage();

    await click(rowByName('Łukasz Żółć'));

    const dialog = document.body.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog.textContent).toContain('Łukasz Żółć');
    expect(dialog.textContent).toContain('Etap 1');
    expect(dialog.textContent).toContain('Zadanie ukryte');
    expect(dialog.textContent).toContain('Sekretna odznaka');
    expect(dialog.textContent).toContain('Eliksir × 1');
    expect(dialog.textContent).toContain('Pierścień');

    await click(dialog.querySelector('button[aria-label="Zamknij"]'));
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
  });

  it('loads the shop report once in the background, reuses it in the Shop tab and fetches the purchase log on demand', async () => {
    await renderPage();
    expect(fetchShopReport).toHaveBeenCalledTimes(1);
    expect(fetchShopReport).toHaveBeenLastCalledWith(GROUP_ID, { detail: false });

    await click(findButton('Sklep'));
    expect(fetchShopReport).toHaveBeenCalledTimes(1);
    expect(fetchShopReport).toHaveBeenLastCalledWith(GROUP_ID, { detail: false });
    expect(container.querySelector('[data-testid="shop-total-revenue"]').textContent).toContain('35');
    expect(container.textContent).toContain('nie na liście');
    expect(container.textContent).toContain('dodatkowe życie');

    await click(findButton('Uczestnicy'));
    await click(findButton('Sklep'));
    expect(fetchShopReport).toHaveBeenCalledTimes(1);

    fetchShopReport.mockResolvedValue({
      ok: true,
      status: 200,
      report: buildShopReportFixture({ purchases: buildShopPurchaseLogFixture() }),
    });
    await click(container.querySelector('#group-report-shop-log'));
    expect(fetchShopReport).toHaveBeenCalledTimes(2);
    expect(fetchShopReport).toHaveBeenLastCalledWith(GROUP_ID, { detail: true });
    expect(container.textContent).toContain('Dziennik zakupów');
    expect(container.textContent).toContain('Łukasz Żółć');
  });

  const downloadButtonOf = (label) => container.querySelector(
    `button[aria-label="Pobierz: ${label}"], button[aria-label="Download: ${label}"]`,
  );
  const formatDialog = () => [...document.body.querySelectorAll('[role="dialog"]')]
    .find((element) => /Pobierz raport|Download report/.test(element.textContent));
  const formatChoice = (name) => [...(formatDialog()?.querySelectorAll('button') ?? [])]
    .find((button) => (button.getAttribute('aria-label') ?? '').startsWith(name));

  it('downloads the whole group from the header and passes the filters only for PDF', async () => {
    await renderPage();
    await setValue(searchInput(), '  ZOLC ');
    await setValue(selectByLabel('Ranga'), 'none');
    await setValue(selectByLabel('Etap'), '1');
    await click(container.querySelector('#group-report-only-incomplete'));

    await click(downloadButtonOf('Raport grupy'));
    expect(formatDialog()).not.toBeNull();
    await click(formatChoice('PDF, 1 plik'));
    expect(downloadReport).toHaveBeenLastCalledWith({
      groupId: GROUP_ID,
      type: 'gamification',
      format: 'pdf',
      lang: 'pl',
      params: { rankId: 'none', stageId: '1', onlyIncomplete: true, q: 'ZOLC' },
      nameHints: { groupName: 'Grupa testowa' },
    });
    expect(document.body.textContent).toContain('Pobrano plik');
    expect(document.body.textContent).toContain('raport-grupa-grupa-testowa-2026-12-10.pdf');

    await click(downloadButtonOf('Raport grupy'));
    await click(formatChoice('CSV, ZIP · 5 plików'));
    expect(downloadReport).toHaveBeenLastCalledWith(expect.objectContaining({ format: 'csv', params: {} }));
  });

  it('downloads the shop report from the shop tab with the purchase-log switch as detail', async () => {
    await renderPage();
    await click(findButton('Sklep'));

    await click(downloadButtonOf('Raport sklepu'));
    await click(formatChoice('PDF, 1 plik'));
    expect(downloadReport).toHaveBeenLastCalledWith(expect.objectContaining({
      type: 'shop',
      format: 'pdf',
      params: { detail: false },
    }));

    fetchShopReport.mockResolvedValue({
      ok: true,
      status: 200,
      report: buildShopReportFixture({ purchases: buildShopPurchaseLogFixture() }),
    });
    await click(container.querySelector('#group-report-shop-log'));
    await click(downloadButtonOf('Raport sklepu'));
    await click(formatChoice('Inne, JSON, XML'));
    await click(formatChoice('JSON, 1 plik'));
    expect(downloadReport).toHaveBeenLastCalledWith(expect.objectContaining({
      type: 'shop',
      format: 'json',
      params: { detail: true },
    }));
  });

  it('links back to the reports hub and opens the shop tab from ?tab=shop', async () => {
    await renderPage('?tab=shop');

    expect(findButton('← Raporty').getAttribute('href')).toBe(`/groups/${GROUP_ID}/activities/tools`);
    expect(container.querySelector('#group-report-panel-shop')).not.toBeNull();
    expect(container.textContent).not.toContain('Pobierz CSV');
  });

  it('prints through window.print', async () => {
    await renderPage();

    await click(findButton('Drukuj / zapisz jako PDF'));

    expect(window.print).toHaveBeenCalledTimes(1);
  });

  it('shows an error with retry and recovers', async () => {
    fetchGamificationReport.mockResolvedValueOnce({ ok: false, status: 500, report: null, error: 'Błąd serwera podczas generowania raportu.' });
    await renderPage();

    expect(container.querySelector('[role="alert"]').textContent).toContain('Błąd serwera');

    await click(findButton('Spróbuj ponownie'));
    expect(fetchGamificationReport).toHaveBeenCalledTimes(2);
    expect(rows()).toHaveLength(3);
  });

  it('shows a clear message for 403', async () => {
    fetchGamificationReport.mockResolvedValue({ ok: false, status: 403, report: null, error: 'Brak uprawnień do raportu tej grupy.' });
    await renderPage();

    expect(container.querySelector('[role="alert"]').textContent).toContain('Nie masz uprawnień do raportu tej grupy');
    expect(findButton('Spróbuj ponownie')).toBeUndefined();
  });

  it('shows the empty-group message', async () => {
    fetchGamificationReport.mockResolvedValue({
      ok: true,
      status: 200,
      report: buildGamificationReportFixture({ students: [] }),
    });
    await renderPage();

    expect(container.textContent).toContain('Brak uczestników');
    expect(kpi('students')).toContain('0');
    expect(container.querySelector('[role="tablist"]')).toBeNull();
    expect(container.querySelector('.group-report__filters')).toBeNull();
    expect(container.querySelector('.group-report__download-hint')).toBeNull();
    expect(container.textContent).not.toContain('Filtry wpływają na widok, wydruk i PDF z tej strony');
  });

  it('shows the filters hint immediately before the filters, not in the header', async () => {
    await renderPage();

    expect(container.textContent).toContain('Filtry wpływają na widok, wydruk i PDF z tej strony');
    expect(container.textContent).not.toContain('Eksporty CSV, JSON i XML obejmują całą grupę');
    expect(container.querySelector('header .group-report__download-hint')).toBeNull();
    const filters = container.querySelector('.group-report__filters');
    expect(filters.previousElementSibling.classList.contains('group-report__download-hint')).toBe(true);
    expect(filters.previousElementSibling.textContent).toContain(
      'Filtry wpływają na widok, wydruk i PDF z tej strony',
    );
  });

  it('shows the English filters hint when the language cookie is English', async () => {
    document.cookie = 'CURRENTLANGUAGE=english';
    await renderPage();

    expect(container.querySelector('.group-report__download-hint').textContent).toBe(
      'Filters affect the on-screen view, the print and the PDF from this page. CSV/JSON/XML exports cover the whole group.',
    );
  });

  it('opens the English format modal from Pobierz', async () => {
    document.cookie = 'CURRENTLANGUAGE=english';
    await renderPage();
    await click(downloadButtonOf('Group report'));
    expect(formatDialog().textContent).toContain('Download report');
    expect(formatChoice('PDF, 1 file')).toBeDefined();
    expect(formatChoice('CSV, ZIP · 5 files')).toBeDefined();
    expect(formatChoice('Other, JSON, XML')).toBeDefined();
  });

  it('keeps the loaded data when a refresh fails', async () => {
    await renderPage();
    fetchGamificationReport.mockResolvedValue({ ok: false, status: 500, report: null, error: 'Błąd serwera podczas generowania raportu.' });

    await click(findButton('Odśwież'));

    expect(rows()).toHaveLength(3);
    expect(container.querySelector('[role="alert"]').textContent).toContain('Błąd serwera');
  });

  describe('print view', () => {
    const printView = () => container.querySelector('[data-testid="group-report-print"]');
    const printHeadings = () => [...printView().querySelectorAll('h2')].map((heading) => heading.textContent);
    const participantRows = () => [...printView().querySelectorAll('#group-report-print-participants + table tbody tr')];

    async function dispatchPrintEvent(name) {
      await act(async () => {
        window.dispatchEvent(new Event(name));
      });
    }

    it('renders nothing for print while the page is shown on screen', async () => {
      await renderPage();

      expect(printView()).toBeNull();
      expect(document.documentElement.classList.contains(PRINTING_CLASS)).toBe(false);
      expect(container.textContent).toContain('wybierz orientację poziomą');
    });

    it('prints all three sections with the filtered participants and the filters in words', async () => {
      await renderPage();
      await setValue(searchInput(), 'ZOLC');
      await click(findButton('Drukuj / zapisz jako PDF'));

      expect(window.print).toHaveBeenCalledTimes(1);
      expect(printHeadings()).toEqual(['Uczestnicy', 'Aktywności', 'Macierz zaliczeń', 'Sklep', 'Statystyki grupy']);
      expect(printView().querySelector('h1').textContent).toBe('Raport grupy: Grupa testowa');
      expect(printView().textContent).toContain('Filtry: szukana fraza: „ZOLC”');
      expect(printView().textContent).toContain('Uczestnicy: 1 z 3');
      expect(participantRows()).toHaveLength(1);
      expect(participantRows()[0].textContent).toContain('Łukasz Żółć');
      expect(participantRows()[0].textContent).toContain('2/3 (67%)');
      expect(participantRows()[0].textContent).toContain('2: Pierwszy krok, Sekretna odznaka (tajna)');
      expect(printView().textContent).not.toContain('Anna Kowalska');
    });

    it('prints every section regardless of the active tab and without a filter says so', async () => {
      await renderPage();
      await click(findButton('Aktywności'));
      await click(findButton('Drukuj / zapisz jako PDF'));

      expect(printHeadings()).toEqual(['Uczestnicy', 'Aktywności', 'Macierz zaliczeń', 'Sklep', 'Statystyki grupy']);
      expect(printView().textContent).toContain('Filtry: brak (wszyscy uczestnicy)');
      expect(participantRows()).toHaveLength(3);
    });

    it('prints one row per activity with completion counts as text, hidden ones marked', async () => {
      await renderPage();
      await click(findButton('Drukuj / zapisz jako PDF'));

      const rows = [...printView().querySelectorAll('#group-report-print-activities + table tbody tr')];
      expect(rows.map((row) => row.textContent)).toEqual([
        'Zadanie AEtap 1102/3 (67%)',
        'Zadanie BEtap 1202/3 (67%)',
        'Zadanie ukryte (ukryta)Etap 2301/3 (33%)',
      ]);
    });

    it('prints the shop totals, items and — with the switch on — the purchase log', async () => {
      await renderPage();
      fetchShopReport.mockResolvedValue({
        ok: true,
        status: 200,
        report: buildShopReportFixture({ purchases: buildShopPurchaseLogFixture() }),
      });
      await click(findButton('Sklep'));
      await click(container.querySelector('#group-report-shop-log'));
      await click(findButton('Drukuj / zapisz jako PDF'));

      expect(printView().querySelector('[data-testid="print-shop-total-revenue"]').textContent).toContain('35');
      expect(printView().textContent).toContain('Eliksir');
      expect(printView().textContent).toContain('nie na liście');
      expect(printView().textContent).toContain('Dziennik zakupów');
    });

    it('prints a one-line notice instead of the shop when its request failed', async () => {
      fetchShopReport.mockResolvedValue({ ok: false, status: 500, report: null, error: 'Błąd serwera' });
      await renderPage();
      await click(findButton('Drukuj / zapisz jako PDF'));

      expect(printHeadings()).toEqual(['Uczestnicy', 'Aktywności', 'Macierz zaliczeń', 'Sklep', 'Statystyki grupy']);
      expect(printView().querySelector('[data-testid="print-shop-notice"]').textContent).toContain('Raport sklepu nie został wczytany');
    });

    it('uses plain tables only: no DataTable, progress bars or tooltips', async () => {
      await renderPage();
      await click(findButton('Drukuj / zapisz jako PDF'));

      expect(printView().querySelectorAll('table').length).toBeGreaterThanOrEqual(3);
      expect(printView().querySelector('[class*="data-table"]')).toBeNull();
      expect(printView().querySelector('progress')).toBeNull();
      expect(printView().querySelector('[class*="tooltip"]')).toBeNull();
      expect(printView().querySelector('img, svg')).toBeNull();
    });

    it('swaps the document title and the root class while printing and restores them after', async () => {
      await renderPage();
      await click(findButton('Drukuj / zapisz jako PDF'));

      expect(document.title).toBe(PRINT_TITLE);
      expect(document.documentElement.classList.contains(PRINTING_CLASS)).toBe(true);

      await dispatchPrintEvent('afterprint');
      expect(printView()).toBeNull();
      expect(document.title).toBe(ORIGINAL_TITLE);
      expect(document.documentElement.classList.contains(PRINTING_CLASS)).toBe(false);
    });

    it('renders on beforeprint (Ctrl/Cmd+P) and removes the view on afterprint', async () => {
      await renderPage();

      await dispatchPrintEvent('beforeprint');
      expect(printView()).not.toBeNull();
      expect(document.title).toBe(PRINT_TITLE);
      expect(window.print).not.toHaveBeenCalled();

      await dispatchPrintEvent('afterprint');
      expect(printView()).toBeNull();
      expect(document.title).toBe(ORIGINAL_TITLE);
    });

    it('uses the English words in the title and the view for the English UI', async () => {
      document.cookie = 'CURRENTLANGUAGE=english';
      await renderPage();
      await dispatchPrintEvent('beforeprint');

      expect(document.title).toBe('report-group-grupa-testowa-2026-12-10');
      expect(printView().querySelector('h1').textContent).toBe('Group report: Grupa testowa');
      expect(printView().textContent).toContain('Filters: none (all participants)');
      expect(printView().textContent).toContain('Group statistics');
    });

    it('prints automatically once for ?print=1 after the shop report settled, and drops the flag', async () => {
      await renderPage('?print=1');
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(window.print).toHaveBeenCalledTimes(1);
      expect(printHeadings()).toEqual(['Uczestnicy', 'Aktywności', 'Macierz zaliczeń', 'Sklep', 'Statystyki grupy']);

      await dispatchPrintEvent('afterprint');
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(window.print).toHaveBeenCalledTimes(1);
    });
  });
});
