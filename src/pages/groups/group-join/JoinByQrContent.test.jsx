import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/joinByQr.api.js', () => ({
  fetchJoinPreview: vi.fn(),
  confirmJoin: vi.fn(),
}));

vi.mock('../../../context/SessionContext.jsx', () => ({
  useSession: vi.fn(),
}));

vi.mock('../../../hooks/useRegistrationComplete.js', () => ({
  useRegistrationComplete: vi.fn(),
}));

import { readPendingJoin } from '../../../auth/pendingJoin.js';
import { useSession } from '../../../context/SessionContext.jsx';
import { useRegistrationComplete } from '../../../hooks/useRegistrationComplete.js';
import { confirmJoin, fetchJoinPreview } from '../../../services/joinByQr.api.js';
import JoinByQrContent from './JoinByQrContent.jsx';

const TOKEN = 'AbCdEfGhIjKlMnOpQrSt_-0123456789abcdefghi';
const GROUP = { id: 100001, name: 'Algorytmy 2026', lecturerName: 'Jan Kowalski' };
const READY = { ok: true, code: 'ready', status: 200, group: GROUP, expiresAt: '2099-01-01T12:00:00.000Z' };

function LocationProbe() {
  const location = useLocation();
  return createElement('div', { 'data-testid': 'location' }, location.pathname);
}

describe('JoinByQrContent', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    window.sessionStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    useSession.mockReturnValue({ isLoading: false, isAuthenticated: true });
    useRegistrationComplete.mockReturnValue({ isChecking: false, isComplete: true });
    fetchJoinPreview.mockResolvedValue(READY);
    confirmJoin.mockResolvedValue({ ok: true, code: 'enrolled', status: 200, groupId: 100001, enrollmentId: 9 });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderPage(token = TOKEN) {
    await act(async () => {
      root.render(createElement(
        MemoryRouter,
        { initialEntries: [`/join/${token}`] },
        createElement(
          Routes,
          null,
          createElement(Route, { path: '/join/:token', element: createElement(JoinByQrContent) }),
          createElement(Route, { path: '*', element: createElement(LocationProbe) }),
        ),
        createElement(LocationProbe),
      ));
    });
  }

  const pathname = () => container.querySelector('[data-testid="location"]')?.textContent;
  const viewState = () => container.querySelector('[data-join-view]')?.getAttribute('data-join-view');
  const button = (label) => [...container.querySelectorAll('button')].find((element) => element.textContent.trim() === label);

  it('saves the pending join and redirects an anonymous visitor to /login without calling the API', async () => {
    useSession.mockReturnValue({ isLoading: false, isAuthenticated: false });

    await renderPage();

    expect(pathname()).toBe('/login');
    expect(readPendingJoin()).toBe(TOKEN);
    expect(fetchJoinPreview).not.toHaveBeenCalled();
  });

  it('sends an authenticated user with an unfinished registration through /login first', async () => {
    useRegistrationComplete.mockReturnValue({ isChecking: false, isComplete: false });

    await renderPage();

    expect(pathname()).toBe('/login');
    expect(readPendingJoin()).toBe(TOKEN);
    expect(fetchJoinPreview).not.toHaveBeenCalled();
  });

  it('waits while the session is loading', async () => {
    useSession.mockReturnValue({ isLoading: true, isAuthenticated: false });

    await renderPage();

    expect(viewState()).toBe('loading');
    expect(readPendingJoin()).toBeNull();
    expect(fetchJoinPreview).not.toHaveBeenCalled();
  });

  it('shows the confirm screen with group, lecturer and expiry, then joins and opens the group', async () => {
    await renderPage();

    expect(viewState()).toBe('ready');
    expect(container.textContent).toContain('Algorytmy 2026');
    expect(container.textContent).toContain('Jan Kowalski');
    expect(container.textContent).toContain('Kod ważny do');
    expect(button('Anuluj')).toBeDefined();
    expect(confirmJoin).not.toHaveBeenCalled();

    await act(async () => {
      button('Dołącz do grupy').click();
    });

    expect(confirmJoin).toHaveBeenCalledWith(TOKEN);
    expect(pathname()).toBe('/groups/100001/home');
    expect(readPendingJoin()).toBeNull();
  });

  it('says so when the code has no expiry date', async () => {
    fetchJoinPreview.mockResolvedValue({ ...READY, expiresAt: null });

    await renderPage();

    expect(container.textContent).toContain('Kod bez terminu ważności');
  });

  it('offers to open the group when the user is already a member', async () => {
    fetchJoinPreview.mockResolvedValue({ ...READY, code: 'already_member' });

    await renderPage();
    expect(viewState()).toBe('already_member');

    await act(async () => {
      button('Przejdź do grupy').click();
    });
    expect(pathname()).toBe('/groups/100001/home');
  });

  it.each([
    ['expired', 'Kod wygasł'],
    ['revoked', 'Kod został unieważniony'],
    ['exhausted', 'Limit użyć kodu został wyczerpany'],
    ['not_found', 'Nie znaleziono kodu'],
    ['not_student', 'To konto nie jest kontem studenta'],
    ['wrong_organization', 'Inna organizacja'],
  ])('shows the %s state without a join button', async (code, title) => {
    fetchJoinPreview.mockResolvedValue({ ok: false, code, status: 410 });

    await renderPage();

    expect(viewState()).toBe(code);
    expect(container.querySelector('h1').textContent).toBe(title);
    expect(button('Dołącz do grupy')).toBeUndefined();
    expect(button('Spróbuj ponownie')).toBeUndefined();
  });

  it('shows a retryable network error and reloads the preview on retry', async () => {
    fetchJoinPreview.mockResolvedValueOnce({ ok: false, code: 'network_error', status: 0 });

    await renderPage();
    expect(viewState()).toBe('network_error');

    await act(async () => {
      button('Spróbuj ponownie').click();
    });

    expect(fetchJoinPreview).toHaveBeenCalledTimes(2);
    expect(viewState()).toBe('ready');
  });

  it('shows the 429 message with a retry button', async () => {
    fetchJoinPreview.mockResolvedValue({ ok: false, code: 'rate_limited', status: 429 });

    await renderPage();

    expect(viewState()).toBe('rate_limited');
    expect(container.textContent).toContain('Zbyt wiele prób, spróbuj za chwilę');
    expect(button('Spróbuj ponownie')).toBeDefined();
  });

  it('treats a malformed token as not found without any request', async () => {
    await renderPage('short');

    expect(viewState()).toBe('not_found');
    expect(fetchJoinPreview).not.toHaveBeenCalled();
  });

  it('redirects to /login when the preview answers 401', async () => {
    fetchJoinPreview.mockResolvedValue({ ok: false, code: 'unauthorized', status: 401 });

    await renderPage();

    expect(pathname()).toBe('/login');
    expect(readPendingJoin()).toBe(TOKEN);
  });

  it('keeps the confirm screen and shows a retryable error when confirm hits a network error or 429', async () => {
    confirmJoin.mockResolvedValueOnce({ ok: false, code: 'rate_limited', status: 429 });

    await renderPage();
    await act(async () => {
      button('Dołącz do grupy').click();
    });

    expect(viewState()).toBe('ready');
    expect(container.querySelector('[role="alert"]').textContent).toContain('Zbyt wiele prób');

    await act(async () => {
      button('Dołącz do grupy').click();
    });
    expect(pathname()).toBe('/groups/100001/home');
  });

  it('switches to the matching state when confirm reports the code was just revoked', async () => {
    confirmJoin.mockResolvedValue({ ok: false, code: 'revoked', status: 410 });

    await renderPage();
    await act(async () => {
      button('Dołącz do grupy').click();
    });

    expect(viewState()).toBe('revoked');
  });

  it('redirects to /login when confirm answers 401 and keeps the pending join', async () => {
    confirmJoin.mockResolvedValue({ ok: false, code: 'unauthorized', status: 401 });

    await renderPage();
    await act(async () => {
      button('Dołącz do grupy').click();
    });

    expect(pathname()).toBe('/login');
    expect(readPendingJoin()).toBe(TOKEN);
  });
});
