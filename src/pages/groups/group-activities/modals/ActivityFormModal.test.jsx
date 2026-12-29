/**
 * @file ActivityFormModal.test.jsx
 * @description Tests for optional story and didactic descriptions in ActivityFormModal.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => 'polish',
}));

vi.mock('../../../../components/ui/index.js', () => ({
  Modal: ({ isOpen, title, onConfirm, confirmDisabled, children }) => (
    isOpen
      ? createElement(
        'div',
        { 'data-testid': 'activity-modal' },
        createElement('h2', null, title),
        children,
        createElement('button', { type: 'button', 'data-testid': 'confirm-btn', disabled: confirmDisabled, onClick: onConfirm }, 'Dodaj'),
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

vi.mock('../../../../components/ui/AssetSvg/AssetSvg.jsx', () => ({
  default: () => null,
}));

vi.mock('../../group-rewards/shared/RewardsCurrencyLabel.jsx', () => ({
  default: ({ htmlFor, children }) => createElement('label', { htmlFor }, children),
}));

import ActivityFormModal from './ActivityFormModal.jsx';

function setInputValue(element, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('ActivityFormModal — optional descriptions', () => {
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

  it('renders description labels without asterisks and allows creating an activity without descriptions', () => {
    const onConfirm = vi.fn();

    act(() => {
      root.render(createElement(ActivityFormModal, {
        isOpen: true,
        stageName: 'Etap 1',
        onClose: vi.fn(),
        onConfirm,
      }));
    });

    expect(container.querySelector('label[for="activity-story"]')?.textContent).toBe('Opis fabularny');
    expect(container.querySelector('label[for="activity-edu"]')?.textContent).toBe('Opis dydaktyczny');

    act(() => {
      setInputValue(container.querySelector('#activity-name'), 'Zadanie 1');
      setInputValue(container.querySelector('#activity-reward'), '20');
    });

    const confirmBtn = container.querySelector('[data-testid="confirm-btn"]');
    expect(confirmBtn.disabled).toBe(false);

    act(() => {
      confirmBtn.click();
    });

    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Zadanie 1',
      reward: 20,
      description0: '',
      description1: '',
    }));
  });
});
