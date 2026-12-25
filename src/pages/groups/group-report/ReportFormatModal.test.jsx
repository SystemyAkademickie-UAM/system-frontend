import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../../components/ui/Toast/Toast.jsx';
import { downloadReport } from '../../../services/groupReports.api.js';
import ReportDownloadControl from './ReportDownloadControl.jsx';

vi.mock('../../../services/groupReports.api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  downloadReport: vi.fn(),
}));

describe('ReportFormatModal', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    downloadReport.mockResolvedValue({ filename: 'raport-grupa-efef-2026-12-14.pdf' });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderControl(props = {}) {
    await act(async () => {
      root.render(
        createElement(
          ToastProvider,
          null,
          createElement(ReportDownloadControl, {
            groupId: '100001',
            type: 'gamification',
            reportLabel: 'Raport grupy',
            ...props,
          }),
        ),
      );
    });
  }

  const downloadButton = () => container.querySelector('button[aria-label^="Pobierz:"], button[aria-label^="Download:"]');
  const dialog = () => document.body.querySelector('[role="dialog"]');
  const choice = (name) => [...(dialog()?.querySelectorAll('button') ?? [])]
    .find((button) => (button.getAttribute('aria-label') ?? '').startsWith(name));

  async function click(element) {
    await act(async () => {
      element.click();
    });
  }

  it('opens three format buttons with gamification CSV as a ZIP of 5 files', async () => {
    await renderControl();
    await click(downloadButton());

    expect(choice('PDF, 1 plik')).toBeDefined();
    expect(choice('CSV, ZIP · 5 plików')).toBeDefined();
    expect(choice('Inne, JSON, XML')).toBeDefined();
  });

  it('shows 1 file for shop CSV', async () => {
    await renderControl({ type: 'shop', reportLabel: 'Raport sklepu' });
    await click(downloadButton());
    expect(choice('CSV, 1 plik')).toBeDefined();
  });

  it('swaps Inne to JSON/XML and Back returns', async () => {
    await renderControl();
    await click(downloadButton());
    await click(choice('Inne, JSON, XML'));

    expect(choice('JSON, 1 plik')).toBeDefined();
    expect(choice('XML, 1 plik')).toBeDefined();
    expect(dialog().textContent).toContain('Wstecz');

    await click([...dialog().querySelectorAll('button')].find((button) => button.textContent.includes('Wstecz')));
    expect(choice('PDF, 1 plik')).toBeDefined();
    expect(choice('Inne, JSON, XML')).toBeDefined();
  });

  it('closes on Escape and backdrop', async () => {
    await renderControl();
    await click(downloadButton());
    expect(dialog()).not.toBeNull();

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(dialog()).toBeNull();

    await click(downloadButton());
    await click(document.body.querySelector('.maq-modal__backdrop'));
    expect(dialog()).toBeNull();
  });

  it('downloads PDF, CSV, JSON and XML with the current language', async () => {
    await renderControl();
    await click(downloadButton());
    await click(choice('PDF, 1 plik'));
    expect(downloadReport).toHaveBeenCalledWith(expect.objectContaining({ format: 'pdf', lang: 'pl', type: 'gamification' }));
    expect(dialog()).toBeNull();

    await click(downloadButton());
    await click(choice('CSV, ZIP · 5 plików'));
    expect(downloadReport).toHaveBeenCalledWith(expect.objectContaining({ format: 'csv', lang: 'pl' }));

    await click(downloadButton());
    await click(choice('Inne, JSON, XML'));
    await click(choice('JSON, 1 plik'));
    expect(downloadReport).toHaveBeenCalledWith(expect.objectContaining({ format: 'json', lang: 'pl' }));

    await click(downloadButton());
    await click(choice('Inne, JSON, XML'));
    await click(choice('XML, 1 plik'));
    expect(downloadReport).toHaveBeenCalledWith(expect.objectContaining({ format: 'xml', lang: 'pl' }));
  });

  it('disables format buttons while pending, shows the error and allows retry', async () => {
    let finish;
    downloadReport.mockReturnValue(new Promise((resolve, reject) => {
      finish = { resolve, reject };
    }));
    await renderControl();
    await click(downloadButton());
    await click(choice('PDF, 1 plik'));

    expect(choice('PDF').disabled).toBe(true);
    expect(choice('CSV').disabled).toBe(true);
    expect(choice('PDF').getAttribute('aria-busy')).toBe('true');

    await act(async () => {
      finish.reject(new Error('Serwer niedostępny'));
    });
    expect(dialog().querySelector('[role="alert"]').textContent).toContain('Serwer niedostępny');
    expect(choice('PDF, 1 plik').disabled).toBe(false);

    downloadReport.mockResolvedValue({ filename: 'raport-grupa-efef-2026-12-14.pdf' });
    await click(choice('PDF, 1 plik'));
    expect(downloadReport).toHaveBeenCalledTimes(2);
    expect(dialog()).toBeNull();
  });

  it('returns focus to Pobierz after close', async () => {
    await renderControl();
    await click(downloadButton());
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    await act(async () => {
      await new Promise((resolve) => {
        window.setTimeout(resolve, 0);
      });
    });
    expect(document.activeElement).toBe(downloadButton());
  });
});
