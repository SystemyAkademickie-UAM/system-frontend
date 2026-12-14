/**
 * @file GroupBannerPicker.test.jsx
 * @description Tests for the out-of-disk-space notice of the banner picker and its shortcuts to the
 * gallery and color modes.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const languageState = vi.hoisted(() => ({ current: 'polish' }));

vi.mock('../../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => languageState.current,
}));

vi.mock('../../../../services/banners.api.js', () => ({
  fetchPredefinedBanners: vi.fn().mockResolvedValue([]),
}));

import GroupBannerPicker from './GroupBannerPicker.jsx';

const FILE_VALUE = {
  mode: 'file',
  galleryPath: null,
  color: '#3366ff',
  file: new File(['x'], 'baner.png', { type: 'image/png' }),
  previewUrl: 'data:image/png;base64,AAAA',
  existingDriveRef: null,
  cleared: false,
};

const MB = 1024 * 1024;

describe('GroupBannerPicker out-of-space notice', () => {
  let container;
  let root;
  let onChange;

  const render = async (props = {}) => {
    await act(async () => {
      root.render(createElement(MemoryRouter, null, createElement(GroupBannerPicker, { value: FILE_VALUE, onChange, ...props })));
    });
  };

  const buttonByText = (text) => Array.from(container.querySelectorAll('button')).find((button) => button.textContent === text);
  const click = async (element) => {
    await act(async () => {
      element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
  };

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    languageState.current = 'polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    onChange = vi.fn();
    window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.unstubAllGlobals();
  });

  it('shows nothing extra without a quota error', async () => {
    await render();
    expect(container.querySelector('[data-testid="banner-quota-notice"]')).toBeNull();
  });

  it('explains the quota failure and suggests the gallery or a color', async () => {
    await render({ quotaExceeded: { quotaBytes: 100 * MB, usedBytes: 100 * MB } });

    const notice = container.querySelector('[data-testid="banner-quota-notice"]');
    expect(notice.textContent).toContain(
      'Brak miejsca w przestrzeni dyskowej organizacji (zajęte 100 z 100 MB). Wybierz gotowy baner z galerii albo kolor — nie zajmują miejsca na dysku.',
    );
    expect(buttonByText('Wybierz z galerii')).toBeDefined();
    expect(buttonByText('Wybierz kolor')).toBeDefined();
  });

  it('is available in English', async () => {
    languageState.current = 'english';
    await render({ quotaExceeded: { quotaBytes: 100 * MB, usedBytes: 99 * MB } });

    expect(container.querySelector('[data-testid="banner-quota-notice"]').textContent).toContain(
      'Your organization is out of disk space (99 of 100 MB used). Choose a preset banner from the gallery or a color — they use no disk space.',
    );
    expect(buttonByText('Choose from gallery')).toBeDefined();
    expect(buttonByText('Choose a color')).toBeDefined();
  });

  it('switches the picker to the gallery and to the color mode without changing the selection', async () => {
    await render({ quotaExceeded: { quotaBytes: 100 * MB, usedBytes: 100 * MB } });
    expect(container.querySelector('.group-banner-picker__file')).not.toBeNull();

    await click(buttonByText('Wybierz z galerii'));
    expect(container.querySelector('.group-banner-picker__file')).toBeNull();
    expect(container.textContent).toContain('Brak banerów w galerii.');

    await click(buttonByText('Wybierz kolor'));
    expect(container.textContent).toContain('Wybierz kolor tła');
    expect(container.textContent).not.toContain('Brak banerów w galerii.');
    expect(onChange).not.toHaveBeenCalled();
  });
});
