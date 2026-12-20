import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../services/groupTemplates.api.js', async () => {
  const actual = await vi.importActual('../../services/groupTemplates.api.js');
  return {
    ...actual,
    exportGroupTemplatesJson: vi.fn(),
  };
});

vi.mock('../../utils/templates/templateJsonFile.js', async () => {
  const actual = await vi.importActual('../../utils/templates/templateJsonFile.js');
  return {
    ...actual,
    triggerJsonFileDownload: vi.fn(),
  };
});

import { exportGroupTemplatesJson } from '../../services/groupTemplates.api.js';
import { triggerJsonFileDownload } from '../../utils/templates/templateJsonFile.js';
import ExportTemplatesModal from './ExportTemplatesModal.jsx';

const TEMPLATES = [
  { id: 1, name: 'Algorytmy', description: 'Opis A', isPublic: true },
  { id: 2, name: 'Bazy danych', description: 'Opis B', isPublic: false },
];

describe('ExportTemplatesModal', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderModal(props = {}) {
    const onClose = props.onClose ?? vi.fn();
    const onExported = props.onExported ?? vi.fn();
    await act(async () => {
      root.render(
        createElement(ExportTemplatesModal, {
          isOpen: true,
          onClose,
          onExported,
          templates: TEMPLATES,
          scope: props.scope ?? 'my',
        }),
      );
    });
    return { onClose, onExported };
  }

  it('requires at least one selected template before exporting', async () => {
    await renderModal();
    const clearButton = Array.from(document.body.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Odznacz wszystkie'),
    );
    await act(async () => {
      clearButton.click();
    });

    const form = document.body.querySelector('form.export-templates-modal__form');
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(document.body.querySelector('[role="alert"]')?.textContent).toContain(
      'Zaznacz co najmniej jeden szablon',
    );
    expect(exportGroupTemplatesJson).not.toHaveBeenCalled();
  });

  it('exports only selected template ids when subset is chosen', async () => {
    exportGroupTemplatesJson.mockResolvedValue({
      ok: true,
      payload: {
        format: 'maq-group-templates',
        formatVersion: 1,
        templates: [{ name: 'Algorytmy' }],
      },
    });

    const { onClose, onExported } = await renderModal();
    const checkboxes = document.body.querySelectorAll('input[type="checkbox"]');
    expect(checkboxes).toHaveLength(2);

    await act(async () => {
      checkboxes[1].click();
    });

    const form = document.body.querySelector('form.export-templates-modal__form');
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(exportGroupTemplatesJson).toHaveBeenCalledWith({ ids: [1] });
    expect(triggerJsonFileDownload).toHaveBeenCalledTimes(1);
    expect(onExported).toHaveBeenCalledWith(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
