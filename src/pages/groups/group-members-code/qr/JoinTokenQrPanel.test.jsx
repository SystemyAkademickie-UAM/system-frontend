import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../../services/groupJoinTokens.api.js', () => ({
  listJoinTokens: vi.fn(),
  createJoinToken: vi.fn(),
  revokeJoinToken: vi.fn(),
}));

vi.mock('../../../../services/groups.api.js', () => ({
  fetchGroupById: vi.fn(),
}));

vi.mock('../../../../utils/qr/qrCode.js', async (importOriginal) => ({
  ...(await importOriginal()),
  renderQrSvg: vi.fn().mockResolvedValue('<svg viewBox="0 0 29 29"><path d="M4 4h1"/></svg>'),
  renderQrPng: vi.fn(),
}));

import { ToastProvider } from '../../../../components/ui/Toast/Toast.jsx';
import { listJoinTokens, revokeJoinToken } from '../../../../services/groupJoinTokens.api.js';
import { fetchGroupById } from '../../../../services/groups.api.js';
import JoinTokenQrPanel from './JoinTokenQrPanel.jsx';

const GROUP_ID = '100001';
const TOKEN_VALUE = 'AbCdEfGhIjKlMnOpQrSt_-0123456789abcdefghi';
const FAR_FUTURE = '2099-01-01T12:00:00.000Z';

const baseToken = {
  token: TOKEN_VALUE,
  maxUses: null,
  useCount: 0,
  label: null,
  createdAt: '2026-12-01T10:00:00.000Z',
  neverExpires: false,
  expiresAt: FAR_FUTURE,
  status: 'active',
};

const TOKENS = [
  { ...baseToken, id: 1, label: 'Wykład 1', maxUses: 30, useCount: 4 },
  { ...baseToken, id: 2, label: 'Bez końca', neverExpires: true, expiresAt: null },
  { ...baseToken, id: 3, label: 'Stary', expiresAt: '2020-01-01T00:00:00.000Z', status: 'expired' },
  { ...baseToken, id: 4, label: 'Cofnięty', status: 'revoked' },
  { ...baseToken, id: 5, label: 'Pełny', maxUses: 2, useCount: 2, status: 'exhausted' },
];

describe('JoinTokenQrPanel', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    listJoinTokens.mockResolvedValue({ ok: true, status: 200, tokens: TOKENS });
    revokeJoinToken.mockResolvedValue({ ok: true, status: 204 });
    fetchGroupById.mockResolvedValue({ storyName: 'Algorytmy 2026' });
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderPanel() {
    await act(async () => {
      root.render(createElement(
        MemoryRouter,
        null,
        createElement(ToastProvider, null, createElement(JoinTokenQrPanel, { groupId: GROUP_ID })),
      ));
    });
  }

  const rowFor = (label) => [...container.querySelectorAll('tr.data-table__row')]
    .find((row) => row.textContent.includes(label));
  const byLabel = (scope, label) => scope.querySelector(`[aria-label="${label}"]`);

  it('renders the list with status chips and a "Bezterminowy" marker for never-expiring tokens', async () => {
    await renderPanel();

    const statuses = [...container.querySelectorAll('.join-qr-chip')].map((chip) => chip.textContent.trim());
    expect(statuses).toEqual(expect.arrayContaining(['Aktywny', 'Wygasł', 'Unieważniony', 'Wyczerpany', '∞Bezterminowy']));
    expect(rowFor('Bez końca').textContent).toContain('Bezterminowy');
    expect(rowFor('Wykład 1').textContent).toContain('4 / 30');
    expect(rowFor('Bez końca').textContent).toContain('0 / ∞');
    expect(rowFor('Bez końca').querySelector('.join-qr-table__relative')).toBeNull();
  });

  it('shows the QR view with the group name and the "Bezterminowy" line for a never-expiring token', async () => {
    await renderPanel();
    await act(async () => {
      byLabel(rowFor('Bez końca'), 'Pokaż kod QR').click();
    });

    const sheet = document.querySelector('.join-qr-sheet');
    expect(sheet.textContent).toContain('Algorytmy 2026');
    expect(sheet.querySelector('.join-qr-sheet__expiry').textContent).toBe('Bezterminowy — ważny do unieważnienia');
    expect(sheet.textContent).toContain('Zeskanuj, zaloguj się i potwierdź dołączenie');
    expect(sheet.querySelector('svg')).not.toBeNull();
    expect(document.querySelector('.join-qr-view__link').textContent)
      .toBe(`${window.location.origin}/join/${TOKEN_VALUE}`);
  });

  it('shows an absolute expiry date for finite tokens', async () => {
    await renderPanel();
    await act(async () => {
      byLabel(rowFor('Wykład 1'), 'Pokaż kod QR').click();
    });

    const expiry = document.querySelector('.join-qr-sheet__expiry');
    expect(expiry.textContent).toMatch(/^Ważny do /);
    expect(expiry.getAttribute('data-never-expires')).toBe('false');
  });

  it('copies the join link built from the current origin', async () => {
    await renderPanel();
    await act(async () => {
      byLabel(rowFor('Wykład 1'), 'Kopiuj link').click();
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(`${window.location.origin}/join/${TOKEN_VALUE}`);
  });

  it('revokes only after the confirmation step', async () => {
    await renderPanel();
    await act(async () => {
      byLabel(rowFor('Wykład 1'), 'Więcej opcji').click();
    });
    await act(async () => {
      [...document.querySelectorAll('[role="menuitem"]')].find((item) => item.textContent.includes('Unieważnij')).click();
    });

    expect(revokeJoinToken).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('Unieważnić kod QR?');

    await act(async () => {
      [...document.querySelectorAll('.maq-confirm-actions button')].find((button) => button.textContent === 'Unieważnij').click();
    });

    expect(revokeJoinToken).toHaveBeenCalledWith(GROUP_ID, 1);
    expect(listJoinTokens).toHaveBeenCalledTimes(2);
  });

  it('does not offer revoking an already revoked token', async () => {
    await renderPanel();
    await act(async () => {
      byLabel(rowFor('Cofnięty'), 'Więcej opcji')?.click();
    });

    expect([...document.querySelectorAll('[role="menuitem"]')]).toHaveLength(0);
  });

  it('shows an empty state', async () => {
    listJoinTokens.mockResolvedValue({ ok: true, status: 200, tokens: [] });
    await renderPanel();

    expect(container.textContent).toContain('Brak kodów QR.');
  });
});
