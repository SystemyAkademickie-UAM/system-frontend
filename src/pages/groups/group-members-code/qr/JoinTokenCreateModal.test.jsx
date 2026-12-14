import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../../services/groupJoinTokens.api.js', () => ({
  createJoinToken: vi.fn(),
}));

import { createJoinToken } from '../../../../services/groupJoinTokens.api.js';
import JoinTokenCreateModal from './JoinTokenCreateModal.jsx';

const GROUP_ID = '100001';
const CREATED_TOKEN = { id: 1, token: 'abc', expiresAt: null, neverExpires: true };

function setInputValue(element, value) {
  const prototype = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value);
  element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
}

describe('JoinTokenCreateModal', () => {
  let container;
  let root;
  let onCreated;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    onCreated = vi.fn();
    vi.clearAllMocks();
    createJoinToken.mockResolvedValue({ ok: true, status: 201, token: CREATED_TOKEN });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderModal() {
    await act(async () => {
      root.render(createElement(JoinTokenCreateModal, {
        isOpen: true,
        onClose: vi.fn(),
        groupId: GROUP_ID,
        onCreated,
      }));
    });
  }

  const radio = (label) => [...document.querySelectorAll('.join-qr-form__radio')]
    .find((element) => element.textContent.trim() === label)?.querySelector('input');
  const generateButton = () => [...document.querySelectorAll('.maq-modal__footer button')]
    .find((button) => button.textContent.trim() === 'Generuj');
  const customInputs = () => ({
    amount: document.querySelector('input[aria-label="Czas ważności"]'),
    unit: document.querySelector('select[aria-label="Jednostka"]'),
  });

  async function choose(label) {
    await act(async () => {
      radio(label).click();
    });
  }

  async function submit() {
    await act(async () => {
      generateButton().click();
    });
  }

  it('preselects 24 hours and sends ttlMinutes 1440', async () => {
    await renderModal();

    expect(radio('24 godziny').checked).toBe(true);
    await submit();

    expect(createJoinToken).toHaveBeenCalledWith(GROUP_ID, { ttlMinutes: 1440, maxUses: null });
    expect(onCreated).toHaveBeenCalledWith(CREATED_TOKEN);
  });

  it('sends 4320 for 72 hours', async () => {
    await renderModal();
    await choose('72 godziny');
    await submit();

    expect(createJoinToken).toHaveBeenCalledWith(GROUP_ID, { ttlMinutes: 4320, maxUses: null });
  });

  it('validates the custom lifetime boundaries and shows the live expiry', async () => {
    await renderModal();
    await choose('Własny czas');
    const { amount, unit } = customInputs();

    await act(async () => setInputValue(amount, '4'));
    expect(generateButton().disabled).toBe(true);
    expect(document.querySelector('.join-qr-form__custom [role="alert"]').textContent).toContain('5 minut');

    await act(async () => setInputValue(amount, '5'));
    expect(generateButton().disabled).toBe(false);
    expect(document.querySelector('[data-testid="join-qr-live-expiry"]').textContent).toMatch(/^Wygaśnie: /);

    await act(async () => setInputValue(unit, 'days'));
    await act(async () => setInputValue(amount, '365'));
    expect(generateButton().disabled).toBe(false);

    await act(async () => setInputValue(amount, '366'));
    expect(generateButton().disabled).toBe(true);
    expect(document.querySelector('.join-qr-form__custom [role="alert"]').textContent).toContain('365 dni');
  });

  it('sends the custom amount converted to minutes', async () => {
    await renderModal();
    await choose('Własny czas');
    const { amount, unit } = customInputs();
    await act(async () => setInputValue(unit, 'hours'));
    await act(async () => setInputValue(amount, '3'));
    await submit();

    expect(createJoinToken).toHaveBeenCalledWith(GROUP_ID, { ttlMinutes: 180, maxUses: null });
  });

  it('requires the confirmation checkbox for never-expiring tokens and sends ttlMinutes null', async () => {
    await renderModal();
    await choose('Bez terminu ważności');

    expect(document.body.textContent).toContain(
      'Kod będzie działał, dopóki go nie unieważnisz. Każdy, kto go zdobędzie, będzie mógł dołączyć do grupy.',
    );
    expect(generateButton().disabled).toBe(true);

    await act(async () => {
      document.querySelector('#join-token-never-ack').click();
    });
    expect(generateButton().disabled).toBe(false);

    await submit();
    expect(createJoinToken).toHaveBeenCalledWith(GROUP_ID, { ttlMinutes: null, maxUses: null });
  });

  it('sends max uses and a trimmed label', async () => {
    await renderModal();
    const [maxUses, label] = [...document.querySelectorAll('.join-qr-form__field input')];
    await act(async () => setInputValue(maxUses, '30'));
    await act(async () => setInputValue(label, '  Wykład 1  '));
    await submit();

    expect(createJoinToken).toHaveBeenCalledWith(GROUP_ID, { ttlMinutes: 1440, maxUses: 30, label: 'Wykład 1' });
  });

  it('shows the cap message on HTTP 409 and does not call onCreated', async () => {
    createJoinToken.mockResolvedValue({ ok: false, status: 409, error: 'conflict' });
    await renderModal();
    await submit();

    expect(document.body.textContent).toContain('Osiągnięto limit aktywnych kodów QR');
    expect(onCreated).not.toHaveBeenCalled();
  });
});
