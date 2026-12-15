import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DataTableRowActions } from './DataTable.jsx';

const MOBILE_MEDIA_QUERY_MAX_WIDTH = 639;

const ROW_A = { id: 1, kind: 'a' };
const ROW_B = { id: 2, kind: 'b' };

const isKindA = (row) => row.kind === 'a';
const isKindB = (row) => row.kind === 'b';

const rowActions = {
  inlineActions: [
    { id: 'only-a', label: 'Tylko A', ariaLabel: 'Akcja A', isVisible: isKindA, onSelect: vi.fn() },
    { id: 'only-b', label: 'Tylko B', ariaLabel: 'Akcja B', isVisible: isKindB, onSelect: vi.fn() },
    { id: 'always', label: 'Zawsze', ariaLabel: 'Akcja stała', onSelect: vi.fn() },
  ],
  menuItems: [
    { id: 'menu-a', label: 'Menu A', isVisible: isKindA, onSelect: vi.fn() },
    { id: 'menu-b', label: 'Menu B', isVisible: isKindB, onSelect: vi.fn() },
  ],
};

const allHiddenActions = {
  inlineActions: [{ id: 'hidden', label: 'Ukryta', isVisible: () => false, onSelect: vi.fn() }],
  menuItems: [{ id: 'hidden-menu', label: 'Ukryte menu', isVisible: () => false, onSelect: vi.fn() }],
};

function mockMatchMedia(isMobile) {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: isMobile && query === `(max-width: ${MOBILE_MEDIA_QUERY_MAX_WIDTH}px)`,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

describe('DataTableRowActions isVisible', () => {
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
    delete window.matchMedia;
  });

  async function renderActions(row, actions) {
    await act(async () => {
      root.render(createElement(DataTableRowActions, { row, rowActions: actions }));
    });
  }

  async function openMenu() {
    await act(async () => {
      container.querySelector('[aria-label="Więcej opcji"]').click();
    });
    return [...document.querySelectorAll('[role="menuitem"]')].map((item) => item.textContent);
  }

  it('hides an inline item for rows where isVisible is false (desktop)', async () => {
    mockMatchMedia(false);
    await renderActions(ROW_A, rowActions);

    expect(container.querySelector('[aria-label="Akcja A"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Akcja B"]')).toBeNull();

    const menuTexts = await openMenu();
    expect(menuTexts).toEqual(['Menu A']);
  });

  it('keeps items without isVisible always visible', async () => {
    mockMatchMedia(false);
    await renderActions(ROW_B, rowActions);

    expect(container.querySelector('[aria-label="Akcja stała"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Akcja B"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Akcja A"]')).toBeNull();
  });

  it('keeps an actions list without isVisible unchanged', async () => {
    mockMatchMedia(false);
    await renderActions(ROW_A, {
      inlineActions: [{ id: 'plain', label: 'Zwykła', ariaLabel: 'Zwykła akcja', onSelect: vi.fn() }],
      menuItems: [{ id: 'plain-menu', label: 'Zwykłe menu', onSelect: vi.fn() }],
    });

    expect(container.querySelector('[aria-label="Zwykła akcja"]')).not.toBeNull();
    expect(await openMenu()).toEqual(['Zwykłe menu']);
  });

  it('does not fold a hidden inline item into the mobile menu', async () => {
    mockMatchMedia(true);
    await renderActions(ROW_A, rowActions);

    expect(container.querySelector('[aria-label="Akcja A"]')).toBeNull();

    const menuTexts = await openMenu();
    expect(menuTexts).toEqual(['Tylko A', 'Zawsze', 'Menu A']);
    expect(menuTexts).not.toContain('Tylko B');
  });

  it('renders no actions when every item is hidden', async () => {
    mockMatchMedia(false);
    await renderActions(ROW_A, allHiddenActions);

    expect(container.innerHTML).toBe('');
  });

  it('renders no actions on mobile when every item is hidden', async () => {
    mockMatchMedia(true);
    await renderActions(ROW_A, allHiddenActions);

    expect(container.innerHTML).toBe('');
  });
});
