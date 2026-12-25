import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/groupReports.api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  downloadReport: vi.fn(),
  fetchReportPdfBlob: vi.fn(),
}));

vi.mock('../../../services/printReportPdf.js', () => ({
  printReportPdfBlob: vi.fn(),
}));

vi.mock('../../../services/students.api.js', () => ({
  fetchGroupStudents: vi.fn(),
}));

import { ToastProvider } from '../../../components/ui/Toast/Toast.jsx';
import { downloadReport, fetchReportPdfBlob } from '../../../services/groupReports.api.js';
import { printReportPdfBlob } from '../../../services/printReportPdf.js';
import { fetchGroupStudents } from '../../../services/students.api.js';
import ToolsContent from './ToolsContent.jsx';

const GROUP_ID = '100001';
const REPORT_TYPES = ['gamification', 'shop', 'completions', 'stage', 'participant'];
const STAGES = [{ id: 11, name: 'Wprowadzenie' }, { id: 12, name: 'Projekt' }];
const PARTICIPANTS = [
  { accountId: 9, name: 'Żaneta', surname: 'Łękawska', nickname: 'zan' },
  { accountId: 10, name: 'Jan', surname: 'Kowalski', nickname: '' },
];

describe('ToolsContent reports hub', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    window.localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    fetchGroupStudents.mockResolvedValue(PARTICIPANTS);
    downloadReport.mockResolvedValue({ filename: 'raport-grupa-efef-2026-12-14.pdf' });
    fetchReportPdfBlob.mockResolvedValue({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      filename: 'raport-grupa-efef-2026-12-14.pdf',
    });
    printReportPdfBlob.mockResolvedValue('printed');
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => new Response(JSON.stringify({ stages: STAGES }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })));
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.unstubAllGlobals();
  });

  async function renderTools(path = `/groups/${GROUP_ID}/activities/tools`, routePath = '/groups/:groupId/activities/tools') {
    await act(async () => {
      root.render(
        createElement(
          MemoryRouter,
          { initialEntries: [path] },
          createElement(
            ToastProvider,
            null,
            createElement(
              Routes,
              null,
              createElement(Route, { path: routePath, element: createElement(ToolsContent) }),
            ),
          ),
        ),
      );
    });
  }

  const rowOf = (type) => container.querySelector(`[data-report-type="${type}"]`);
  const controlLabels = (row) => [...row.querySelectorAll('button, a')]
    .map((element) => element.tagName.toLowerCase() + ':' + (element.getAttribute('aria-label') ?? '').split(':')[0]);
  const downloadButton = (type) => rowOf(type).querySelector('button[aria-label^="Pobierz:"], button[aria-label^="Download:"]');
  const printButton = (type) => rowOf(type).querySelector('button[aria-label^="Drukuj:"], button[aria-label^="Print:"]');
  const formatDialog = () => [...document.body.querySelectorAll('[role="dialog"]')]
    .find((element) => /Pobierz raport|Download report/.test(element.textContent));
  const formatChoice = (name) => [...(formatDialog()?.querySelectorAll('button') ?? [])]
    .find((button) => (button.getAttribute('aria-label') ?? '').startsWith(name));

  async function click(element) {
    await act(async () => {
      element.click();
    });
  }

  it('shows one "Raporty" section with the five report types and no old CSV panel', async () => {
    await renderTools();

    expect([...container.querySelectorAll('h2')].map((heading) => heading.textContent)).toEqual(['Raporty']);
    expect([...container.querySelectorAll('[data-report-type]')].map((row) => row.dataset.reportType)).toEqual(REPORT_TYPES);
    expect([...container.querySelectorAll('h3')].map((heading) => heading.textContent)).toEqual([
      'Raport grupy',
      'Raport sklepu',
      'Raport zaliczeń',
      'Raport etapu',
      'Raport uczestnika',
    ]);
    expect(container.textContent).not.toContain('Pliki CSV');
    expect(container.textContent).not.toContain('Generuj');
    expect(container.querySelector('.activities-tools-page__tool-btn')).toBeNull();
    expect(container.textContent).not.toContain('Eksporty obejmują całą grupę');
  });

  it('gives every report a Download button and no format select or Open', async () => {
    await renderTools();

    REPORT_TYPES.forEach((type) => {
      expect(downloadButton(type)).toBeDefined();
      expect(rowOf(type).querySelector('select')).toBeNull();
    });
    expect(container.textContent).not.toContain('Otwórz');
    expect(container.textContent).not.toContain('Open');
  });

  it('puts a Print button on every report row and never links to the old print page', async () => {
    await renderTools();

    REPORT_TYPES.forEach((type) => {
      expect(printButton(type)).toBeDefined();
      expect(printButton(type).tagName).toBe('BUTTON');
      expect(printButton(type).getAttribute('href')).toBeNull();
    });
    expect(container.querySelector('a[href*="tools/report"]')).toBeNull();
    expect(controlLabels(rowOf('completions'))).toEqual(['button:Pobierz', 'button:Drukuj']);
  });

  it('renders the same list in the admin perspective with Print buttons', async () => {
    await renderTools(`/groups/${GROUP_ID}/admin/activities/tools`, '/groups/:groupId/admin/activities/tools');

    expect([...container.querySelectorAll('[data-report-type]')].map((row) => row.dataset.reportType)).toEqual(REPORT_TYPES);
    expect(printButton('gamification')).toBeDefined();
    expect(container.querySelector('a[href*="tools/report"]')).toBeNull();
    expect(container.querySelectorAll('select')).toHaveLength(0);
  });

  it('fetches the group PDF in the UI language and prints it on the hub page', async () => {
    await renderTools();
    const pathBefore = window.location.pathname;

    await click(printButton('gamification'));

    expect(fetchReportPdfBlob).toHaveBeenCalledWith(expect.objectContaining({
      groupId: GROUP_ID,
      type: 'gamification',
      lang: 'pl',
      params: {},
    }));
    expect(printReportPdfBlob).toHaveBeenCalledTimes(1);
    expect(window.location.pathname).toBe(pathBefore);
  });

  it('opens the stage picker before printing and prints nothing on cancel', async () => {
    await renderTools();

    await click(printButton('stage'));
    expect(fetchReportPdfBlob).not.toHaveBeenCalled();
    const dialog = document.body.querySelector('[role="dialog"]');
    expect(dialog.textContent).toContain('Wybierz etap');
    await click(dialog.querySelector('button[aria-label="Zamknij"]'));
    expect(fetchReportPdfBlob).not.toHaveBeenCalled();
    expect(printReportPdfBlob).not.toHaveBeenCalled();

    await click(printButton('stage'));
    const picker = document.body.querySelector('[role="dialog"]');
    await click([...picker.querySelectorAll('[role="radio"]')].find((option) => option.textContent === 'Projekt'));
    await click([...picker.querySelectorAll('button')].find((button) => button.textContent === 'Wybierz'));
    expect(fetchReportPdfBlob).toHaveBeenCalledWith(expect.objectContaining({
      type: 'stage',
      params: { stageId: 12 },
    }));
    expect(printReportPdfBlob).toHaveBeenCalledTimes(1);
  });

  it('shows the backend message when the print PDF request fails', async () => {
    fetchReportPdfBlob.mockRejectedValue(new Error('Brak uprawnień do raportu tej grupy.'));
    await renderTools();

    await click(printButton('shop'));

    expect(document.body.textContent).toContain('Brak uprawnień do raportu tej grupy.');
    expect(printReportPdfBlob).not.toHaveBeenCalled();
    expect(printButton('shop').disabled).toBe(false);
  });

  it('opens the format modal from Pobierz and downloads with language and success toast', async () => {
    await renderTools();
    downloadReport.mockResolvedValue({ filename: 'raport-zaliczenia-efef-2026-12-14.xml' });
    await click(downloadButton('completions'));
    expect(formatDialog()).not.toBeNull();
    await click(formatChoice('Inne, JSON, XML'));
    await click(formatChoice('XML, 1 plik'));

    expect(downloadReport).toHaveBeenCalledTimes(1);
    expect(downloadReport).toHaveBeenCalledWith(expect.objectContaining({
      groupId: GROUP_ID,
      type: 'completions',
      format: 'xml',
      lang: 'pl',
      params: {},
    }));
    expect(document.body.textContent).toContain('Pobrano plik');
    expect(document.body.textContent).toContain('raport-zaliczenia-efef-2026-12-14.xml');
  });

  it('sends lang=en and English modal labels when the UI language is English', async () => {
    document.cookie = 'CURRENTLANGUAGE=english';
    await renderTools();

    expect(container.querySelector('h2').textContent).toBe('Reports');
    await click(downloadButton('gamification'));
    expect(formatDialog().textContent).toContain('Download report');
    expect(formatChoice('CSV, ZIP · 4 files')).toBeDefined();
    await click(formatChoice('PDF, 1 file'));
    expect(downloadReport).toHaveBeenCalledWith(expect.objectContaining({ type: 'gamification', lang: 'en', format: 'pdf' }));
  });

  it('shows the server message in the modal and allows retry', async () => {
    downloadReport.mockRejectedValue(new Error('Brak uprawnień do raportu tej grupy.'));
    await renderTools();

    await click(downloadButton('shop'));
    await click(formatChoice('PDF, 1 plik'));

    expect(formatDialog().querySelector('[role="alert"]').textContent).toContain('Brak uprawnień do raportu tej grupy.');
    expect(formatChoice('PDF, 1 plik').disabled).toBe(false);
  });

  it('disables format buttons in the modal while downloading', async () => {
    let finishDownload;
    downloadReport.mockReturnValue(new Promise((resolve) => {
      finishDownload = resolve;
    }));
    await renderTools();

    await click(downloadButton('shop'));
    await click(formatChoice('PDF, 1 plik'));

    expect(formatChoice('PDF').disabled).toBe(true);
    expect(formatChoice('PDF').getAttribute('aria-busy')).toBe('true');
    expect(downloadButton('gamification').disabled).toBe(false);

    await act(async () => {
      finishDownload({ filename: 'raport-sklep-efef-2026-12-14.pdf' });
    });
    expect(formatDialog()).toBeUndefined();
  });

  it('asks for a stage first and downloads the chosen one', async () => {
    await renderTools();

    await click(downloadButton('stage'));
    expect(downloadReport).not.toHaveBeenCalled();
    const dialog = document.body.querySelector('[role="dialog"]');
    expect(dialog.textContent).toContain('Wybierz etap');
    expect(dialog.textContent).not.toContain('Generuj');

    await click([...dialog.querySelectorAll('[role="radio"]')].find((option) => option.textContent === 'Projekt'));
    await click([...dialog.querySelectorAll('button')].find((button) => button.textContent === 'Wybierz'));

    expect(downloadReport).not.toHaveBeenCalled();
    expect(formatDialog()).not.toBeNull();
    await click(formatChoice('PDF, 1 plik'));
    expect(downloadReport).toHaveBeenCalledWith(expect.objectContaining({
      type: 'stage',
      params: { stageId: 12 },
      nameHints: { stageName: 'Projekt' },
    }));
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
  });

  it('asks for a participant first and downloads the chosen one', async () => {
    await renderTools();

    await click(downloadButton('participant'));
    const dialog = document.body.querySelector('[role="dialog"]');
    expect(dialog.textContent).toContain('Wybierz osobę');

    await click(dialog.querySelectorAll('[role="radio"]')[0]);
    await click([...dialog.querySelectorAll('button')].find((button) => button.textContent === 'Wybierz'));

    expect(downloadReport).not.toHaveBeenCalled();
    await click(formatChoice('PDF, 1 plik'));
    expect(downloadReport).toHaveBeenCalledWith(expect.objectContaining({
      type: 'participant',
      params: { accountId: 9 },
      nameHints: { nickname: 'zan', surname: 'Łękawska' },
    }));
  });

  it('does not download when the picker is closed without a choice', async () => {
    await renderTools();

    await click(downloadButton('stage'));
    const dialog = document.body.querySelector('[role="dialog"]');
    await click(dialog.querySelector('button[aria-label="Zamknij"]'));

    expect(downloadReport).not.toHaveBeenCalled();
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    expect(formatDialog()).toBeUndefined();
    expect(downloadButton('stage').disabled).toBe(false);
  });

  it('tells the user when the group has no stages', async () => {
    fetch.mockImplementation(async () => new Response(JSON.stringify({ stages: [] }), { status: 200 }));
    await renderTools();

    await click(downloadButton('stage'));

    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    expect(container.textContent).toContain('Brak etapów w tej grupie.');
    expect(downloadReport).not.toHaveBeenCalled();
  });
});
