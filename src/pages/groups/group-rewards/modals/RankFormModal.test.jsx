/**
 * @file RankFormModal.test.jsx
 * @description Tests for optional story and didactic descriptions in RankFormModal.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => 'polish',
}));

vi.mock('../../../../components/ui/index.js', () => ({
  AssetSvg: () => null,
  Divider: () => createElement('hr'),
  Modal: ({ isOpen, title, onConfirm, confirmDisabled, children }) => (
    isOpen
      ? createElement(
        'div',
        { 'data-testid': 'rank-modal' },
        createElement('h2', null, title),
        children,
        createElement('button', { type: 'button', 'data-testid': 'confirm-btn', disabled: confirmDisabled, onClick: onConfirm }, 'Zapisz'),
      )
      : null
  ),
  TextField: ({ id, label, value, onChange }) => (
    createElement(
      'div',
      null,
      createElement('label', { htmlFor: id }, label),
      createElement('input', { id, value, onChange }),
    )
  ),
}));

vi.mock('../../../../components/ui/EmojiPickerField/EmojiPickerField.jsx', () => ({
  default: ({ label }) => createElement('div', null, label),
}));

vi.mock('../shared/RewardsCurrencyLabel.jsx', () => ({
  default: ({ htmlFor, children }) => createElement('label', { htmlFor }, children),
}));

import RankFormModal from './RankFormModal.jsx';

function setInputValue(element, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('RankFormModal — optional story and didactic descriptions', () => {
  let container;
  let root;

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

  it('uses "Opis fabularny" and "Opis dydaktyczny" without asterisks and allows creating a rank with empty descriptions', () => {
    const onConfirm = vi.fn();

    act(() => {
      root.render(createElement(RankFormModal, { isOpen: true, onClose: vi.fn(), onConfirm }));
    });

    expect(container.querySelector('label[for="rank-story"]')?.textContent).toBe('Opis fabularny');
    expect(container.querySelector('label[for="rank-edu"]')?.textContent).toBe('Opis dydaktyczny');
    expect(container.textContent).not.toContain('Status fabularny');

    act(() => {
      setInputValue(container.querySelector('#rank-name'), 'Adept');
      setInputValue(container.querySelector('#rank-cost'), '100');
    });

    const confirmBtn = container.querySelector('[data-testid="confirm-btn"]');
    expect(confirmBtn.disabled).toBe(false);

    act(() => {
      confirmBtn.click();
    });

    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Adept',
      costAmount: 100,
      storyDescription: '',
      didacticDescription: '',
    }));
  });

  it('hydrates and updates both storyDescription and didacticDescription in edit mode', () => {
    const onConfirm = vi.fn();

    act(() => {
      root.render(createElement(RankFormModal, {
        isOpen: true,
        rank: {
          name: 'Mistrz',
          icon: '👑',
          costAmount: 300,
          storyDescription: 'Stara fabuła',
          didacticDescription: 'Stara dydaktyka',
          discount: 10,
        },
        onClose: vi.fn(),
        onConfirm,
      }));
    });

    expect(container.querySelector('#rank-story').value).toBe('Stara fabuła');
    expect(container.querySelector('#rank-edu').value).toBe('Stara dydaktyka');

    act(() => {
      setInputValue(container.querySelector('#rank-edu'), 'Nowy opis dydaktyczny');
    });
    act(() => {
      container.querySelector('[data-testid="confirm-btn"]').click();
    });

    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Mistrz',
      storyDescription: 'Stara fabuła',
      didacticDescription: 'Nowy opis dydaktyczny',
    }));
  });
});
