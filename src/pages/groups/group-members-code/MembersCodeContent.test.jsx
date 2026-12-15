import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/groupJoinTokens.api.js', () => ({
  listJoinTokens: vi.fn(),
  createJoinToken: vi.fn(),
  revokeJoinToken: vi.fn(),
}));

vi.mock('../../../services/groups.api.js', () => ({
  fetchGroupById: vi.fn(),
}));

vi.mock('../../../utils/qr/qrCode.js', async (importOriginal) => ({
  ...(await importOriginal()),
  renderQrSvg: vi.fn().mockResolvedValue('<svg viewBox="0 0 29 29"><path d="M4 4h1"/></svg>'),
  renderQrPng: vi.fn(),
}));

vi.mock('./MembersCodeContentWindow.jsx', async () => {
  const { createElement: h } = await import('react');
  return {
    default: ({ editCodeId }) => h('div', { 'data-testid': 'code-window', 'data-edit-code-id': String(editCodeId) }),
  };
});

import { ToastProvider } from '../../../components/ui/Toast/Toast.jsx';
import { ENROLLMENT_CODES_MAX_COUNT } from '../../../constants/fieldLimits.js';
import { JOIN_TOKEN_MAX_ACTIVE_PER_GROUP } from '../../../constants/joinToken.constants.js';
import { createJoinToken, listJoinTokens, revokeJoinToken } from '../../../services/groupJoinTokens.api.js';
import { fetchGroupById } from '../../../services/groups.api.js';
import MembersCodeContent from './MembersCodeContent.jsx';

const GROUP_ID = '100001';
const TOKEN_VALUE = 'AbCdEfGhIjKlMnOpQrSt_-0123456789abcdefghi';
const FAR_FUTURE = '2099-01-01T12:00:00.000Z';
const REVOKED_AND_EXPIRED_COUNT = 5;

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

const CODES = [
  { id: 1, code: 'ABC123', isActive: true, expiresAt: FAR_FUTURE, maxUses: 5, useCount: 1 },
  { id: 2, code: 'XYZ789', isActive: false, expiresAt: null, maxUses: null, useCount: 0 },
];

// Identyfikatory tokenów (1, 2) celowo nakładają się na identyfikatory zwykłych kodów.
const TOKENS = [
  { ...baseToken, id: 1, label: 'Wykład 1', maxUses: 30, useCount: 4 },
  { ...baseToken, id: 2, label: 'Bez końca', neverExpires: true, expiresAt: null },
  { ...baseToken, id: 3, label: 'Stary', expiresAt: '2020-01-01T00:00:00.000Z', status: 'expired' },
  { ...baseToken, id: 4, label: 'Cofnięty', status: 'revoked' },
  { ...baseToken, id: 5, label: 'Pełny', maxUses: 2, useCount: 2, status: 'exhausted' },
];

const makeCodes = (count) => Array.from({ length: count }, (_, index) => ({
  id: index + 1, code: `CODE${index + 1}`, isActive: true, expiresAt: null, maxUses: null, useCount: 0,
}));

const makeTokens = (count, status = 'active', idOffset = 0) => Array.from({ length: count }, (_, index) => ({
  ...baseToken, id: idOffset + index + 1, label: `QR ${status} ${idOffset + index + 1}`, status,
}));

function mockEnrollmentCodes({ codes = CODES, status = 200 } = {}) {
  global.fetch = vi.fn(async (url, init) => {
    if (init.method === 'DELETE') {
      return { ok: true, status: 204, text: async () => '' };
    }
    return {
      ok: status < 400,
      status,
      text: async () => JSON.stringify(status < 400 ? codes : {}),
    };
  });
}

function setInputValue(element, value) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('MembersCodeContent', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('ResizeObserver', class {
      observe() {}

      unobserve() {}

      disconnect() {}
    });
    mockEnrollmentCodes();
    listJoinTokens.mockResolvedValue({ ok: true, status: 200, tokens: TOKENS });
    revokeJoinToken.mockResolvedValue({ ok: true, status: 204 });
    createJoinToken.mockResolvedValue({
      ok: true,
      status: 201,
      token: { ...baseToken, id: 9, label: 'Nowy', neverExpires: false },
    });
    fetchGroupById.mockResolvedValue({ storyName: 'Algorytmy 2026' });
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    document.cookie = 'CURRENTLANGUAGE=polish';
    delete window.matchMedia;
    vi.unstubAllGlobals();
  });

  async function renderPage() {
    await act(async () => {
      root.render(createElement(
        MemoryRouter,
        { initialEntries: [`/groups/${GROUP_ID}/members/codes`] },
        createElement(
          ToastProvider,
          null,
          createElement(
            Routes,
            null,
            createElement(Route, { path: '/groups/:groupId/members/codes', element: createElement(MembersCodeContent) }),
          ),
        ),
      ));
    });
  }

  const rowFor = (text) => [...container.querySelectorAll('tr.data-table__row')]
    .find((row) => row.textContent.includes(text));
  const byLabel = (scope, label) => scope.querySelector(`[aria-label="${label}"]`);
  const allBodyRows = () => [...container.querySelectorAll('tr.data-table__row')];
  const toolbarButton = (label) => [...document.querySelectorAll('.members-code-page__add-btn')]
    .find((button) => button.textContent.trim() === label);
  const typeOptions = () => [...document.querySelectorAll('.join-qr-type__option')];
  const typeOption = (title) => typeOptions().find((option) => option.textContent.includes(title));
  const menuItems = () => [...document.querySelectorAll('[role="menuitem"]')];

  async function click(element) {
    await act(async () => {
      element.click();
    });
  }

  async function openRowMenu(row) {
    await click(byLabel(row, 'Więcej opcji'));
    return menuItems().map((item) => item.textContent);
  }

  async function closeMenu() {
    await click(document.querySelector('.data-table__menu-backdrop'));
  }

  async function openTypeDialog() {
    await click(toolbarButton('Generuj nowy kod'));
  }

  it('lists both kinds in ONE table; only QR rows carry the QR badge', async () => {
    await renderPage();

    // DataTable renders a header table and a body table, so "one table" = one DataTable with one body.
    expect(container.querySelectorAll('.data-table-wrap')).toHaveLength(1);
    expect(container.querySelectorAll('table.data-table--body')).toHaveLength(1);
    expect(allBodyRows()).toHaveLength(CODES.length + TOKENS.length);

    const badgedRows = allBodyRows().filter((row) => row.querySelector('.join-qr-chip--kind'));
    expect(badgedRows).toHaveLength(TOKENS.length);
    expect(rowFor('ABC123').querySelector('.join-qr-chip--kind')).toBeNull();
    expect(rowFor('XYZ789').querySelector('.join-qr-chip--kind')).toBeNull();
    expect(rowFor('Wykład 1').querySelector('.join-qr-chip--kind').getAttribute('aria-label')).toBe('Kod QR');

    expect(container.textContent).not.toContain('Kody QR');
    expect([...document.querySelectorAll('button')].some((button) => button.textContent.includes('Generuj kod QR'))).toBe(false);
  });

  it('shows status chips, the "Bezterminowy" marker, validity and uses for both kinds', async () => {
    await renderPage();

    const chipTexts = [...container.querySelectorAll('tbody .join-qr-chip')].map((chip) => chip.textContent.trim());
    expect(chipTexts).toEqual(expect.arrayContaining(['Aktywny', 'Wygasł', 'Unieważniony', 'Wyczerpany', '∞Bezterminowy']));
    expect(rowFor('Bez końca').textContent).toContain('Bezterminowy');
    expect(rowFor('Bez końca').querySelector('.members-code-table__relative')).toBeNull();
    expect(rowFor('Wykład 1').querySelector('.members-code-table__relative')).not.toBeNull();
    expect(rowFor('Wykład 1').textContent).toContain('4 / 30');
    expect(rowFor('Bez końca').textContent).toContain('0 / ∞');

    expect(rowFor('ABC123').textContent).toContain('Aktywny');
    expect(rowFor('ABC123').textContent).toContain('1 / 5');
    expect(rowFor('XYZ789').textContent).toContain('Nieaktywny');
    expect(rowFor('XYZ789').textContent).toContain('Brak');
    expect(rowFor('XYZ789').textContent).toContain('0 / ∞');
  });

  it('offers regular rows copy / edit / delete and no QR actions', async () => {
    await renderPage();
    const row = rowFor('ABC123');

    expect(byLabel(row, 'Skopiuj kod dostępu')).not.toBeNull();
    expect(byLabel(row, 'Pokaż kod QR')).toBeNull();
    expect(byLabel(row, 'Kopiuj link')).toBeNull();

    const items = await openRowMenu(row);
    expect(items.some((text) => text.includes('Edytuj kod'))).toBe(true);
    expect(items.some((text) => text === 'Usuń kod')).toBe(true);
    expect(items.some((text) => text.includes('Unieważnij'))).toBe(false);
  });

  it('offers QR rows show / copy link / revoke and no regular actions; revoked rows have no revoke', async () => {
    await renderPage();
    const row = rowFor('Wykład 1');

    expect(byLabel(row, 'Pokaż kod QR')).not.toBeNull();
    expect(byLabel(row, 'Kopiuj link')).not.toBeNull();
    expect(byLabel(row, 'Skopiuj kod dostępu')).toBeNull();

    const items = await openRowMenu(row);
    expect(items).toEqual(['Unieważnij']);
    await closeMenu();

    const revokedRow = rowFor('Cofnięty');
    expect(byLabel(revokedRow, 'Pokaż kod QR')).not.toBeNull();
    expect(byLabel(revokedRow, 'Więcej opcji')).toBeNull();
  });

  it('copies a regular code and deletes it through the unchanged endpoint', async () => {
    await renderPage();
    await click(byLabel(rowFor('ABC123'), 'Skopiuj kod dostępu'));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('ABC123');

    await openRowMenu(rowFor('ABC123'));
    await click(menuItems().find((item) => item.textContent === 'Usuń kod'));

    const deleteCall = global.fetch.mock.calls.find(([, init]) => init.method === 'DELETE');
    expect(deleteCall[0]).toMatch(new RegExp(`/groups/${GROUP_ID}/enrollment-codes/1$`));
  });

  it('has one "Generuj nowy kod" button opening the type dialog; "Zwykły kod dostępu" opens the regular window', async () => {
    await renderPage();

    expect(toolbarButton('Generuj nowy kod')).toBeDefined();
    expect(document.querySelector('.join-qr-type')).toBeNull();

    await openTypeDialog();
    expect(document.body.textContent).toContain('Jaki kod chcesz wygenerować?');
    expect(typeOptions()).toHaveLength(2);
    expect(typeOption('Zwykły kod dostępu')).toBeDefined();
    expect(typeOption('Kod QR')).toBeDefined();
    expect(typeOption('Zwykły kod dostępu').textContent).toContain('Kod wpisywany ręcznie przez studenta.');
    expect(typeOption('Kod QR').textContent).toContain('Student skanuje kod, loguje się i potwierdza dołączenie do grupy.');
    expect(document.activeElement).toBe(typeOption('Zwykły kod dostępu'));

    await click(typeOption('Zwykły kod dostępu'));

    expect(document.querySelector('.join-qr-type')).toBeNull();
    expect(document.querySelector('[data-testid="code-window"]').getAttribute('data-edit-code-id')).toBe('0');
    expect(document.querySelector('.join-qr-modal--create')).toBeNull();
    expect(document.querySelector('.join-qr-sheet')).toBeNull();
  });

  it('opens the existing QR create window with 24 hours preselected after choosing "Kod QR"', async () => {
    await renderPage();
    await openTypeDialog();
    await click(typeOption('Kod QR'));

    expect(document.querySelector('.join-qr-type')).toBeNull();
    expect(document.querySelector('[data-testid="code-window"]')).toBeNull();
    expect(document.querySelector('.join-qr-modal--create')).not.toBeNull();
    expect(document.querySelectorAll('.maq-modal')).toHaveLength(1);

    const radios = [...document.querySelectorAll('.join-qr-form__radio')];
    expect(radios.map((radio) => radio.textContent.trim())).toEqual([
      '24 godziny', '72 godziny', 'Własny czas', 'Bez terminu ważności',
    ]);
    expect(radios[0].querySelector('input').checked).toBe(true);
  });

  it('closes the type dialog with "Anuluj" without opening anything', async () => {
    await renderPage();
    await openTypeDialog();
    await click([...document.querySelectorAll('.join-qr-type button')].find((button) => button.textContent === 'Anuluj'));

    expect(document.querySelector('.maq-modal')).toBeNull();
    expect(document.querySelector('[data-testid="code-window"]')).toBeNull();
  });

  it('creates a QR token with the same body as before and opens the QR view', async () => {
    await renderPage();
    await openTypeDialog();
    await click(typeOption('Kod QR'));
    await click([...document.querySelectorAll('.maq-modal__footer button')].find((button) => button.textContent.trim() === 'Generuj'));

    expect(createJoinToken).toHaveBeenCalledWith(GROUP_ID, { ttlMinutes: 1440, maxUses: null });
    expect(document.querySelector('.join-qr-modal--create')).toBeNull();
    expect(document.querySelector('.join-qr-sheet')).not.toBeNull();
    expect(document.querySelector('.join-qr-sheet').textContent).toContain('Algorytmy 2026');
    expect(listJoinTokens).toHaveBeenCalledTimes(2);
  });

  it('shows the QR view with the group name and the "Bezterminowy" line for a never-expiring token', async () => {
    await renderPage();
    await click(byLabel(rowFor('Bez końca'), 'Pokaż kod QR'));

    const sheet = document.querySelector('.join-qr-sheet');
    expect(sheet.textContent).toContain('Algorytmy 2026');
    expect(sheet.querySelector('.join-qr-sheet__expiry').textContent).toBe('Bezterminowy — ważny do unieważnienia');
    expect(sheet.textContent).toContain('Zeskanuj, zaloguj się i potwierdź dołączenie');
    expect(sheet.querySelector('svg')).not.toBeNull();
    expect(document.querySelector('.join-qr-view__link').textContent)
      .toBe(`${window.location.origin}/join/${TOKEN_VALUE}`);
  });

  it('shows an absolute expiry date for finite tokens', async () => {
    await renderPage();
    await click(byLabel(rowFor('Wykład 1'), 'Pokaż kod QR'));

    const expiry = document.querySelector('.join-qr-sheet__expiry');
    expect(expiry.textContent).toMatch(/^Ważny do /);
    expect(expiry.getAttribute('data-never-expires')).toBe('false');
  });

  it('copies the join link built from the current origin', async () => {
    await renderPage();
    await click(byLabel(rowFor('Wykład 1'), 'Kopiuj link'));

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(`${window.location.origin}/join/${TOKEN_VALUE}`);
  });

  it('revokes only after the confirmation step', async () => {
    await renderPage();
    await openRowMenu(rowFor('Wykład 1'));
    await click(menuItems().find((item) => item.textContent.includes('Unieważnij')));

    expect(revokeJoinToken).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('Unieważnić kod QR?');

    await click([...document.querySelectorAll('.maq-confirm-actions button')].find((button) => button.textContent === 'Unieważnij'));

    expect(revokeJoinToken).toHaveBeenCalledWith(GROUP_ID, 1);
    expect(listJoinTokens).toHaveBeenCalledTimes(2);
  });

  it('shows an empty state only when both lists are empty', async () => {
    mockEnrollmentCodes({ codes: [] });
    listJoinTokens.mockResolvedValue({ ok: true, status: 200, tokens: [] });
    await renderPage();

    expect(container.textContent).toContain('Brak kodów dostępu. Kliknij „Generuj nowy kod”, aby utworzyć pierwszy.');
    expect(container.querySelector('.data-table-wrap')).toBeNull();
  });

  it('does not show the empty state when only QR tokens exist', async () => {
    mockEnrollmentCodes({ codes: [] });
    await renderPage();

    expect(container.textContent).not.toContain('Brak kodów dostępu.');
    expect(allBodyRows()).toHaveLength(TOKENS.length);
  });

  describe('limits', () => {
    it('disables the regular option at the regular limit while QR and the toolbar button stay enabled', async () => {
      mockEnrollmentCodes({ codes: makeCodes(ENROLLMENT_CODES_MAX_COUNT) });
      await renderPage();

      expect(toolbarButton('Generuj nowy kod').disabled).toBe(false);
      await openTypeDialog();

      expect(typeOption('Zwykły kod dostępu').disabled).toBe(true);
      expect(typeOption('Zwykły kod dostępu').textContent)
        .toContain(`Osiągnięto limit ${ENROLLMENT_CODES_MAX_COUNT} kodów dostępu. Usuń kod, aby wygenerować nowy.`);
      expect(typeOption('Kod QR').disabled).toBe(false);
      expect(document.activeElement).toBe(typeOption('Kod QR'));
    });

    it('disables the QR option at the active-QR limit while the regular option stays enabled', async () => {
      listJoinTokens.mockResolvedValue({ ok: true, status: 200, tokens: makeTokens(JOIN_TOKEN_MAX_ACTIVE_PER_GROUP) });
      await renderPage();

      expect(toolbarButton('Generuj nowy kod').disabled).toBe(false);
      await openTypeDialog();

      expect(typeOption('Kod QR').disabled).toBe(true);
      expect(typeOption('Kod QR').textContent)
        .toContain(`Osiągnięto limit ${JOIN_TOKEN_MAX_ACTIVE_PER_GROUP} aktywnych kodów QR. Unieważnij kod, aby wygenerować nowy.`);
      expect(typeOption('Zwykły kod dostępu').disabled).toBe(false);
    });

    it('disables the toolbar button only when both limits are reached', async () => {
      mockEnrollmentCodes({ codes: makeCodes(ENROLLMENT_CODES_MAX_COUNT) });
      listJoinTokens.mockResolvedValue({ ok: true, status: 200, tokens: makeTokens(JOIN_TOKEN_MAX_ACTIVE_PER_GROUP) });
      await renderPage();

      const button = toolbarButton('Generuj nowy kod');
      expect(button.disabled).toBe(true);
      expect(button.title).toContain(`${ENROLLMENT_CODES_MAX_COUNT} kodów dostępu`);
      expect(button.title).toContain(`${JOIN_TOKEN_MAX_ACTIVE_PER_GROUP} aktywnych kodów QR`);
    });

    it('does not count revoked or expired tokens toward the QR limit', async () => {
      listJoinTokens.mockResolvedValue({
        ok: true,
        status: 200,
        tokens: [
          ...makeTokens(JOIN_TOKEN_MAX_ACTIVE_PER_GROUP - 1),
          ...makeTokens(REVOKED_AND_EXPIRED_COUNT, 'revoked', 100),
          ...makeTokens(REVOKED_AND_EXPIRED_COUNT, 'expired', 200),
        ],
      });
      await renderPage();
      await openTypeDialog();

      expect(typeOption('Kod QR').disabled).toBe(false);
    });
  });

  describe('search and keys', () => {
    it('finds a regular code by code and a QR row by label', async () => {
      await renderPage();
      const searchInput = document.querySelector('input[name="enrollment-code-search"]');

      await act(async () => setInputValue(searchInput, 'xyz'));
      expect(allBodyRows()).toHaveLength(1);
      expect(allBodyRows()[0].textContent).toContain('XYZ789');

      await act(async () => setInputValue(searchInput, 'wykład'));
      expect(allBodyRows()).toHaveLength(1);
      expect(allBodyRows()[0].textContent).toContain('Wykład 1');

      await act(async () => setInputValue(searchInput, 'qr'));
      expect(allBodyRows()).toHaveLength(TOKENS.length);
    });

    it('does not log duplicate React keys when ids overlap between kinds', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      await renderPage();

      const keyWarnings = consoleError.mock.calls.filter(([message]) => /same key|unique "key"/i.test(String(message)));
      consoleError.mockRestore();
      expect(keyWarnings).toEqual([]);
      expect(allBodyRows()).toHaveLength(CODES.length + TOKENS.length);
    });
  });

  it('renders the dialog and badge in English with the English cookie', async () => {
    document.cookie = 'CURRENTLANGUAGE=english';
    await renderPage();

    expect(toolbarButton('Generate new code')).toBeDefined();
    expect(rowFor('Wykład 1').querySelector('.join-qr-chip--kind').getAttribute('aria-label')).toBe('QR code');

    await click(toolbarButton('Generate new code'));
    expect(document.body.textContent).toContain('Which code do you want to generate?');
    expect(typeOption('Regular access code').textContent).toContain('A code the student types in manually.');
    expect(typeOption('QR code').textContent)
      .toContain('A student scans the code, signs in and confirms joining the group.');
    expect([...document.querySelectorAll('.join-qr-type button')].some((button) => button.textContent === 'Cancel')).toBe(true);
  });

  describe('partial failure', () => {
    it('keeps the regular rows and shows a QR error when the token list fails', async () => {
      listJoinTokens.mockResolvedValue({ ok: false, status: 500, tokens: [], error: 'Błąd listy QR' });
      await renderPage();

      expect(allBodyRows()).toHaveLength(CODES.length);
      expect(rowFor('ABC123')).toBeDefined();
      const alerts = [...container.querySelectorAll('.members-code-page__error')].map((alert) => alert.textContent);
      expect(alerts).toEqual(['Błąd listy QR']);
    });

    it('keeps the QR rows and shows a code error when the code list fails', async () => {
      mockEnrollmentCodes({ status: 500 });
      await renderPage();

      expect(allBodyRows()).toHaveLength(TOKENS.length);
      expect(rowFor('Wykład 1')).toBeDefined();
      const alerts = [...container.querySelectorAll('.members-code-page__error')].map((alert) => alert.textContent);
      expect(alerts).toEqual(['Nie udało się pobrać kodów (status 500).']);
    });
  });
});
