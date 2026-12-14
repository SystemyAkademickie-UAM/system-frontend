import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/groupReports.api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  downloadReport: vi.fn(),
}));

vi.mock('../../../services/students.api.js', () => ({
  fetchGroupStudents: vi.fn(),
}));

import { ToastProvider } from '../../../components/ui/Toast/Toast.jsx';
import { downloadReport } from '../../../services/groupReports.api.js';
import { fetchGroupStudents } from '../../../services/students.api.js';
import { REPORT_FORMAT_STORAGE_KEY } from '../group-report/reportFormatStorage.js';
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
  const controlLabels = (row) => [...row.querySelectorAll('select, button, a')]
    .map((element) => element.tagName.toLowerCase() + ':' + (element.getAttribute('aria-label') ?? '').split(':')[0]);
  const formatSelect = (type) => rowOf(type).querySelector('select');
  const downloadButton = (type) => rowOf(type).querySelector('button[aria-label^="Pobierz:"], button[aria-label^="Download:"]');

  async function click(element) {
    await act(async () => {
      element.click();
    });
  }

  async function choose(select, value) {
    const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    await act(async () => {
      setter.call(select, value);
      select.dispatchEvent(new Event('change', { bubbles: true }));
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
    expect(container.textContent).toContain('Filtry działają tylko w widoku na ekranie');
  });

  it('gives every report the same format select (PDF preselected) and Download button', async () => {
    await renderTools();

    REPORT_TYPES.forEach((type) => {
      const select = formatSelect(type);
      expect([...select.options].map((option) => option.value)).toEqual(['csv', 'json', 'xml', 'pdf']);
      expect(select.value).toBe('pdf');
      expect(downloadButton(type)).toBeDefined();
    });
  });

  it('adds Open and Print only where a viewer exists, with the shop opening on its tab', async () => {
    await renderTools();

    const actions = (type) => [...rowOf(type).querySelectorAll('a')].map((link) => [link.textContent, link.getAttribute('href')]);
    expect(actions('gamification')).toEqual([
      ['Otwórz', `/groups/${GROUP_ID}/activities/tools/report`],
      ['Drukuj', `/groups/${GROUP_ID}/activities/tools/report?print=1`],
    ]);
    expect(actions('shop')).toEqual([['Otwórz', `/groups/${GROUP_ID}/activities/tools/report?tab=shop`]]);
    ['completions', 'stage', 'participant'].forEach((type) => expect(actions(type)).toEqual([]));
    expect(controlLabels(rowOf('completions'))).toEqual(['select:Format pliku', 'button:Pobierz']);
  });

  it('renders the same list in the admin perspective with admin links', async () => {
    await renderTools(`/groups/${GROUP_ID}/admin/activities/tools`, '/groups/:groupId/admin/activities/tools');

    expect([...container.querySelectorAll('[data-report-type]')].map((row) => row.dataset.reportType)).toEqual(REPORT_TYPES);
    expect(rowOf('gamification').querySelector('a').getAttribute('href')).toBe(`/groups/${GROUP_ID}/admin/activities/tools/report`);
    expect(container.querySelectorAll('select')).toHaveLength(REPORT_TYPES.length);
  });

  it('downloads a whole-group report with the chosen format, language and success toast with the file name', async () => {
    await renderTools();

    await choose(formatSelect('completions'), 'xml');
    downloadReport.mockResolvedValue({ filename: 'raport-zaliczenia-efef-2026-12-14.xml' });
    await click(downloadButton('completions'));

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

  it('sends lang=en and English labels when the UI language is English', async () => {
    document.cookie = 'CURRENTLANGUAGE=english';
    await renderTools();

    expect(container.querySelector('h2').textContent).toBe('Reports');
    await click(downloadButton('gamification'));
    expect(downloadReport).toHaveBeenCalledWith(expect.objectContaining({ type: 'gamification', lang: 'en', format: 'pdf' }));
  });

  it('remembers the last format choice across mounts', async () => {
    await renderTools();
    await choose(formatSelect('shop'), 'json');
    expect(window.localStorage.getItem(REPORT_FORMAT_STORAGE_KEY)).toBe('json');

    act(() => {
      root.unmount();
    });
    root = createRoot(container);
    await renderTools();

    REPORT_TYPES.forEach((type) => expect(formatSelect(type).value).toBe('json'));
  });

  it('shows the server message in an error toast and re-enables the button', async () => {
    downloadReport.mockRejectedValue(new Error('Brak uprawnień do raportu tej grupy.'));
    await renderTools();

    await click(downloadButton('shop'));

    expect(document.body.textContent).toContain('Brak uprawnień do raportu tej grupy.');
    expect(downloadButton('shop').disabled).toBe(false);
  });

  it('shows a spinner and disables only the clicked row while downloading', async () => {
    let finishDownload;
    downloadReport.mockReturnValue(new Promise((resolve) => {
      finishDownload = resolve;
    }));
    await renderTools();

    await click(downloadButton('shop'));

    const shopButton = downloadButton('shop');
    expect(shopButton.textContent).toContain('Pobieranie');
    expect(shopButton.disabled).toBe(true);
    expect(shopButton.getAttribute('aria-busy')).toBe('true');
    expect(shopButton.querySelector('.report-download-control__spinner')).not.toBeNull();
    expect(formatSelect('shop').disabled).toBe(true);
    expect(downloadButton('gamification').disabled).toBe(false);
    expect(container.querySelectorAll('.report-download-control__spinner')).toHaveLength(1);

    await act(async () => {
      finishDownload({ filename: 'raport-sklep-efef-2026-12-14.pdf' });
    });
    expect(downloadButton('shop').disabled).toBe(false);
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
