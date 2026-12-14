/**
 * @file PostFormModal.test.jsx
 * @description The post form disables saving when the markdown content is over the limit.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => 'polish',
}));

import PostFormModal from './PostFormModal.jsx';
import { POST_CONTENT_MAX_LENGTH } from '../../../constants/fieldLimits.js';

describe('PostFormModal — content limit', () => {
  let container;
  let root;

  const renderModal = (text) => {
    act(() => {
      root.render(createElement(PostFormModal, {
        isOpen: true,
        post: { title: 'Temat', text, isPublished: true },
        onClose: () => {},
        onConfirm: () => {},
      }));
    });
  };

  const saveButton = () => Array.from(document.body.querySelectorAll('.maq-modal__footer button'))
    .find((button) => button.textContent === 'Zapisz');

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('allows saving content exactly at the limit', () => {
    renderModal('a'.repeat(POST_CONTENT_MAX_LENGTH));
    expect(POST_CONTENT_MAX_LENGTH).toBe(5000);
    expect(saveButton().disabled).toBe(false);
  });

  it('disables saving one character over the limit', () => {
    renderModal('a'.repeat(POST_CONTENT_MAX_LENGTH + 1));
    expect(saveButton().disabled).toBe(true);
  });
});
