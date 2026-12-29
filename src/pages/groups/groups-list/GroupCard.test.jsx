/**
 * @file GroupCard.test.jsx
 * @description Tests for per-card group hiding menu across roles and languages.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_ROLE } from '../../../navigation/shellTemplates.config.js';

const mockUseAppRole = vi.fn();
const mockUseSessionOptional = vi.fn();
const mockUseUserProfile = vi.fn();

vi.mock('../../../context/AppRoleContext.jsx', () => ({
  useAppRole: () => mockUseAppRole(),
}));

vi.mock('../../../context/SessionContext.jsx', () => ({
  useSessionOptional: () => mockUseSessionOptional(),
}));

vi.mock('../../../context/UserProfileContext.jsx', () => ({
  useUserProfile: () => mockUseUserProfile(),
}));

import GroupCard from './GroupCard.jsx';

const BASE_GROUP = {
  id: '100001',
  storyName: 'Algorytmy I',
  subject: 'Algorytmy i struktury danych',
  lecturer: 'Jan Nowak',
  bannerUrl: null,
  description: null,
  isMine: true,
  isHidden: false,
};

describe('GroupCard hide/unhide menu', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    mockUseUserProfile.mockReturnValue({ profile: { nickname: 'jnowak' } });
    mockUseSessionOptional.mockReturnValue({ role: APP_ROLE.LECTURER });
    mockUseAppRole.mockReturnValue({ role: APP_ROLE.LECTURER });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderCard(props = {}) {
    await act(async () => {
      root.render(
        createElement(
          MemoryRouter,
          null,
          createElement(GroupCard, {
            group: BASE_GROUP,
            ...props,
          }),
        ),
      );
    });
  }

  async function click(element) {
    await act(async () => {
      element.click();
    });
  }

  it('shows "Ukryj grupę" for lecturer own group and invokes onToggleHideGroup', async () => {
    const onToggleHideGroup = vi.fn();
    await renderCard({ onToggleHideGroup });

    const trigger = container.querySelector('.group-card__menu-trigger');
    expect(trigger).not.toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    await click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    const menuItems = [...container.querySelectorAll('[role="menuitem"]')];
    expect(menuItems.map((item) => item.textContent)).toEqual(['Ukryj grupę']);

    await click(menuItems[0]);
    expect(onToggleHideGroup).toHaveBeenCalledTimes(1);
    expect(onToggleHideGroup).toHaveBeenCalledWith(BASE_GROUP);
    expect(container.querySelector('[role="menu"]')).toBeNull();
  });

  it('shows "Odkryj grupę" for hidden student group and supports English labels', async () => {
    mockUseAppRole.mockReturnValue({ role: APP_ROLE.STUDENT });
    mockUseSessionOptional.mockReturnValue({ role: APP_ROLE.STUDENT });
    const hiddenGroup = { ...BASE_GROUP, isHidden: true };
    const onToggleHideGroup = vi.fn();

    await renderCard({ group: hiddenGroup, onToggleHideGroup });
    await click(container.querySelector('.group-card__menu-trigger'));
    expect(container.querySelector('[role="menuitem"]').textContent).toBe('Odkryj grupę');

    act(() => {
      root.unmount();
    });
    root = createRoot(container);
    document.cookie = 'CURRENTLANGUAGE=english';

    await renderCard({ group: hiddenGroup, onToggleHideGroup });
    await click(container.querySelector('.group-card__menu-trigger'));
    expect(container.querySelector('[role="menuitem"]').textContent).toBe('Unhide group');
  });

  it('does not render hide menu for otherGroups (isMine: false)', async () => {
    mockUseAppRole.mockReturnValue({ role: APP_ROLE.STUDENT });
    mockUseSessionOptional.mockReturnValue({ role: APP_ROLE.STUDENT });

    await renderCard({
      group: { ...BASE_GROUP, isMine: false },
      onToggleHideGroup: vi.fn(),
    });

    expect(container.querySelector('.group-card__menu-trigger')).toBeNull();
  });

  it('renders only edit and delete options for admin (no hide option)', async () => {
    mockUseAppRole.mockReturnValue({ role: APP_ROLE.ADMIN });
    mockUseSessionOptional.mockReturnValue({ role: APP_ROLE.ADMIN });

    await renderCard({
      onEditGroup: vi.fn(),
      onDeleteGroup: vi.fn(),
      onToggleHideGroup: vi.fn(),
    });

    await click(container.querySelector('.group-card__menu-trigger'));
    const labels = [...container.querySelectorAll('[role="menuitem"]')].map((item) => item.textContent);
    expect(labels).toEqual(['Edytuj grupę i członków', 'Usuń grupę']);
  });

  it('closes open menu on Escape key and disables hide item while pending', async () => {
    await renderCard({
      onToggleHideGroup: vi.fn(),
      isHidePending: true,
    });

    await click(container.querySelector('.group-card__menu-trigger'));
    const menuItem = container.querySelector('[role="menuitem"]');
    expect(menuItem.disabled).toBe(true);

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(container.querySelector('[role="menu"]')).toBeNull();
  });
});
