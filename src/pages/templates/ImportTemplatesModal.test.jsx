import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../services/groupTemplates.api.js', () => ({
  importGroupTemplatesJson: vi.fn(),
}));

import { importGroupTemplatesJson } from '../../services/groupTemplates.api.js';
import ImportTemplatesModal from './ImportTemplatesModal.jsx';

const SAMPLE_EXPORT = {
  format: 'maq-group-templates',
  formatVersion: 1,
  templates: [
    {
      name: 'Szablon Importowany',
      description: 'Opis testowy',
      isPublic: true,
      data: {
        group: { name: 'Drużyna 1' },
        badges: [{ id: 1 }],
        ranks: [{ id: 1 }, { id: 2 }],
        itemCategories: [],
        items: [],
        posts: [],
        stages: [{ id: 1, activities: [] }],
      },
    },
  ],
};

function makeJsonFile(name, content) {
  const file = new File([content], name, { type: 'application/json' });
  Object.defineProperty(file, 'text', {
    value: async () => content,
  });
  return file;
}

describe('ImportTemplatesModal', () => {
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
    const onImported = props.onImported ?? vi.fn();
    await act(async () => {
      root.render(
        createElement(ImportTemplatesModal, {
          isOpen: true,
          onClose,
          onImported,
          defaultVisibilityMode: props.defaultVisibilityMode ?? 'private',
        }),
      );
    });
    return { onClose, onImported };
  }

  it('validates file extension and shows alert without submitting', async () => {
    await renderModal();
    const input = document.body.querySelector('input[type="file"]');
    const badFile = makeJsonFile('notes.txt', 'hello');

    await act(async () => {
      Object.defineProperty(input, 'files', { value: [badFile], configurable: true });
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(document.body.querySelector('[role="alert"]')?.textContent).toContain('.json');
    expect(importGroupTemplatesJson).not.toHaveBeenCalled();
  });

  it('previews parsed templates, lets user pick visibility/duplicate strategy, and submits', async () => {
    importGroupTemplatesJson.mockResolvedValue({
      ok: true,
      result: { importedCount: 1, skippedCount: 0, imported: [{ id: 10, name: 'Szablon Importowany', isPublic: true }], skipped: [] },
    });

    const { onClose, onImported } = await renderModal();
    const input = document.body.querySelector('input[type="file"]');
    const validFile = makeJsonFile('gallery.json', JSON.stringify(SAMPLE_EXPORT));

    await act(async () => {
      Object.defineProperty(input, 'files', { value: [validFile], configurable: true });
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const bodyText = document.body.textContent;
    expect(bodyText).toContain('Szablon Importowany');
    expect(bodyText).toContain('1 odznak, 2 rang, 0 przedmiotów, 1 etapów');

    const publicRadio = document.body.querySelector('input[name="visibilityMode"][value="public"]');
    const skipRadio = document.body.querySelector('input[name="duplicateStrategy"][value="skip"]');

    await act(async () => {
      publicRadio.click();
      skipRadio.click();
    });

    const form = document.body.querySelector('form.import-templates-modal__form');
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(importGroupTemplatesJson).toHaveBeenCalledWith({
      format: 'maq-group-templates',
      formatVersion: 1,
      templates: SAMPLE_EXPORT.templates,
      visibilityMode: 'public',
      duplicateStrategy: 'skip',
    });
    expect(onImported).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
