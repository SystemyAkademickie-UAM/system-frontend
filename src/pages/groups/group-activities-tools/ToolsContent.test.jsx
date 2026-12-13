import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/groupReports.api.js', () => ({
  downloadGroupReport: vi.fn(),
  downloadStageReport: vi.fn(),
  downloadStudentReport: vi.fn(),
}));

vi.mock('../../../services/students.api.js', () => ({
  fetchGroupStudents: vi.fn(),
}));

import { ToastProvider } from '../../../components/ui/Toast/Toast.jsx';
import { downloadGroupReport } from '../../../services/groupReports.api.js';
import { fetchGroupStudents } from '../../../services/students.api.js';
import ToolsContent from './ToolsContent.jsx';

const GROUP_ID = '100001';

describe('ToolsContent', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    fetchGroupStudents.mockResolvedValue([]);
    downloadGroupReport.mockResolvedValue(undefined);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ stages: [] }), {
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

  async function renderTools(path, routePath) {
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

  const findControl = (label) => [...container.querySelectorAll('button, a')]
    .find((element) => element.textContent.trim() === label);

  it('shows the whole-group report card above the CSV buttons and links to the report page', async () => {
    await renderTools(`/groups/${GROUP_ID}/activities/tools`, '/groups/:groupId/activities/tools');

    const titles = [...container.querySelectorAll('h2')].map((heading) => heading.textContent);
    expect(titles).toEqual(['Raport całej grupy (gamifikacja)', 'Pliki CSV']);
    expect(findControl('Otwórz raport całej grupy').getAttribute('href')).toBe(`/groups/${GROUP_ID}/activities/tools/report`);
  });

  it('links to the admin-perspective report page under the admin route', async () => {
    await renderTools(`/groups/${GROUP_ID}/admin/activities/tools`, '/groups/:groupId/admin/activities/tools');

    expect(findControl('Otwórz raport całej grupy').getAttribute('href')).toBe(`/groups/${GROUP_ID}/admin/activities/tools/report`);
  });

  it('keeps the three CSV buttons and relabels the group one', async () => {
    await renderTools(`/groups/${GROUP_ID}/activities/tools`, '/groups/:groupId/activities/tools');

    const buttonLabels = [...container.querySelectorAll('.activities-tools-page__tool-btn')].map((button) => button.textContent.trim());
    expect(buttonLabels).toEqual([
      'Raport grupy — zaliczenia (CSV)',
      'Generuj raport ETAPU',
      'Generuj raport UCZESTNIKA',
    ]);
  });

  it('still downloads the old group CSV through downloadGroupReport', async () => {
    await renderTools(`/groups/${GROUP_ID}/activities/tools`, '/groups/:groupId/activities/tools');

    await act(async () => {
      findControl('Raport grupy — zaliczenia (CSV)').click();
    });

    expect(downloadGroupReport).toHaveBeenCalledWith(GROUP_ID);
  });
});
