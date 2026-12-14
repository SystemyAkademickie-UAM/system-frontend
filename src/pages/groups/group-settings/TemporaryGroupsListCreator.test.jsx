/**
 * @file TemporaryGroupsListCreator.test.jsx
 * @description Tests for saving group settings with an uploaded banner when the organization is out of disk space.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => 'polish',
}));

vi.mock('../../../services/banners.api.js', () => ({
  fetchPredefinedBanners: vi.fn(),
}));

vi.mock('../../../services/groups.api.js', () => ({
  createGroup: vi.fn(),
  fetchGroupById: vi.fn(),
  updateGroup: vi.fn(),
}));

import { ToastProvider } from '../../../components/ui/Toast/Toast.jsx';
import { fetchPredefinedBanners } from '../../../services/banners.api.js';
import { fetchGroupById, updateGroup } from '../../../services/groups.api.js';
import TemporaryGroupsListCreator from './TemporaryGroupsListCreator.jsx';

const GROUP = {
  storyName: 'Algorytmy',
  subject: 'Informatyka',
  description: 'Opis',
  imageRef: '/assets/banners/space.png',
  bannerUrl: null,
};
const MB = 1024 * 1024;

describe('TemporaryGroupsListCreator banner upload', () => {
  let container;
  let root;
  let fetchMock;
  let pickedInput;

  const flush = async () => {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  };

  const click = async (element) => {
    await act(async () => {
      element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
  };

  const buttonByText = (text) => Array.from(container.querySelectorAll('button')).find((button) => button.textContent === text);

  const chooseBannerFile = async (file) => {
    await click(buttonByText('Własny plik'));
    await click(buttonByText('Wybierz plik banera'));
    await act(async () => {
      pickedInput.onchange({ target: { files: [file] } });
    });
    await flush();
  };

  beforeEach(async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
    fetchGroupById.mockResolvedValue(GROUP);
    fetchPredefinedBanners.mockResolvedValue([]);
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function recordInput() {
      pickedInput = this;
    });

    await act(async () => {
      root.render(
        createElement(
          MemoryRouter,
          { initialEntries: ['/groups/5/settings'] },
          createElement(
            ToastProvider,
            null,
            createElement(Routes, null, createElement(Route, { path: '/groups/:groupId/settings', element: createElement(TemporaryGroupsListCreator) })),
          ),
        ),
      );
    });
    await flush();
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shows the gallery/color suggestion on 413 storage_quota_exceeded, keeps the saved banner and the buttons switch the mode', async () => {
    fetchMock.mockResolvedValue(new Response(
      JSON.stringify({ statusCode: 413, code: 'storage_quota_exceeded', quotaBytes: 100 * MB, usedBytes: 100 * MB, availableBytes: 0, requestedBytes: 1000 }),
      { status: 413, headers: { 'content-type': 'application/json' } },
    ));
    await chooseBannerFile(new File(['x'], 'baner.png', { type: 'image/png' }));

    await click(buttonByText('Zapisz zmiany'));
    await flush();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(updateGroup).not.toHaveBeenCalled();
    const notice = container.querySelector('[data-testid="banner-quota-notice"]');
    expect(notice.textContent).toContain('Brak miejsca w przestrzeni dyskowej organizacji (zajęte 100 z 100 MB). Wybierz gotowy baner z galerii albo kolor');

    await click(buttonByText('Wybierz kolor'));
    expect(container.textContent).toContain('Wybierz kolor tła');
    await click(buttonByText('Wybierz z galerii'));
    expect(container.textContent).toContain('Brak banerów w galerii.');
  });

  it('keeps the generic message for other banner upload failures', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ statusCode: 500 }), { status: 500, headers: { 'content-type': 'application/json' } }));
    await chooseBannerFile(new File(['x'], 'baner.png', { type: 'image/png' }));

    await click(buttonByText('Zapisz zmiany'));
    await flush();

    expect(container.querySelector('[data-testid="banner-quota-notice"]')).toBeNull();
    expect(container.querySelector('.group-settings-form__error').textContent).toBe('Nie udało się przesłać banera.');
    expect(updateGroup).not.toHaveBeenCalled();
  });
});
