/**
 * @file GroupsListContent.test.jsx
 * @description Tests for collapsible hidden groups tile list at the bottom of GroupsListContent.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_ROLE } from '../../../navigation/shellTemplates.config.js';

const mockUseAppRole = vi.fn();
const mockUseSessionOptional = vi.fn();
const mockUseUserProfile = vi.fn();
const mockFetchGroupsCatalog = vi.fn();
const mockSetGroupHidden = vi.fn();

vi.mock('../../../context/AppRoleContext.jsx', () => ({
  useAppRole: () => mockUseAppRole(),
}));

vi.mock('../../../context/SessionContext.jsx', () => ({
  useSessionOptional: () => mockUseSessionOptional(),
}));

vi.mock('../../../context/UserProfileContext.jsx', () => ({
  useUserProfile: () => mockUseUserProfile(),
}));

vi.mock('../../../services/groups.api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchGroupsCatalog: () => mockFetchGroupsCatalog(),
  setGroupHidden: (...args) => mockSetGroupHidden(...args),
}));

vi.mock('./GroupsListHero.jsx', () => ({
  default: () => null,
}));

vi.mock('./GroupsListCreator.jsx', () => ({
  default: () => null,
}));

vi.mock('./modals/GroupEditModal.jsx', () => ({
  default: () => null,
}));

vi.mock('./modals/GroupDeleteConfirmModal.jsx', () => ({
  default: () => null,
}));

import GroupsListContent from './GroupsListContent.jsx';

const VISIBLE_GROUP = {
  id: '100001',
  storyName: 'Algorytmy I',
  subject: 'ASD',
  lecturer: 'Jan Nowak',
  bannerUrl: null,
  description: null,
  isMine: true,
  isHidden: false,
};

const HIDDEN_GROUP = {
  id: '100002',
  storyName: 'Bazy Danych',
  subject: 'BD',
  lecturer: 'Anna Kowalska',
  bannerUrl: null,
  description: null,
  isMine: true,
  isHidden: true,
};

const OTHER_GROUP = {
  id: '100003',
  storyName: 'Sieci Komputerowe',
  subject: 'SK',
  lecturer: 'Piotr Zielinski',
  bannerUrl: null,
  description: null,
  isMine: false,
  isHidden: false,
};

describe('GroupsListContent hidden groups section', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    mockUseUserProfile.mockReturnValue({ profile: { nickname: 'student1' } });
    mockUseAppRole.mockReturnValue({ role: APP_ROLE.STUDENT });
    mockUseSessionOptional.mockReturnValue({ role: APP_ROLE.STUDENT });
    mockFetchGroupsCatalog.mockResolvedValue({
      myGroups: [VISIBLE_GROUP, HIDDEN_GROUP],
      otherGroups: [OTHER_GROUP],
    });
    mockSetGroupHidden.mockImplementation(async (_groupId, hidden) => ({
      ok: true,
      isHidden: hidden,
    }));
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderGroupsList() {
    await act(async () => {
      root.render(
        createElement(
          MemoryRouter,
          null,
          createElement(GroupsListContent),
        ),
      );
    });
  }

  async function click(element) {
    await act(async () => {
      element.click();
    });
  }

  it('renders hidden groups section collapsed by default at the very bottom after other groups', async () => {
    await renderGroupsList();

    const sections = [...container.querySelectorAll('.groups-list__section')];
    expect(sections).toHaveLength(3);
    expect(sections[0].textContent).toContain('Algorytmy I');
    expect(sections[0].textContent).not.toContain('Bazy Danych');
    expect(sections[1].textContent).toContain('Pozostałe grupy');
    expect(sections[1].textContent).toContain('Sieci Komputerowe');
    expect(sections[2].classList.contains('groups-list__hidden-section')).toBe(true);

    const toggle = sections[2].querySelector('.groups-list__hidden-toggle');
    expect(toggle.textContent).toContain('Ukryte grupy (1)');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('#groups-list-hidden-panel')).toBeNull();
    expect(container.textContent).not.toContain('Bazy Danych');
  });

  it('expands hidden groups grid on click and unhides a group back to visible list', async () => {
    await renderGroupsList();

    const toggle = container.querySelector('.groups-list__hidden-toggle');
    await click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const hiddenPanel = container.querySelector('#groups-list-hidden-panel');
    expect(hiddenPanel).not.toBeNull();
    expect(hiddenPanel.textContent).toContain('Bazy Danych');

    await click(hiddenPanel.querySelector('.group-card__menu-trigger'));
    await click(hiddenPanel.querySelector('[role="menuitem"]'));

    expect(mockSetGroupHidden).toHaveBeenCalledWith('100002', false);
    expect(container.querySelector('.groups-list__hidden-section')).toBeNull();
    const myGroupsSection = container.querySelectorAll('.groups-list__section')[0];
    expect(myGroupsSection.textContent).toContain('Algorytmy I');
    expect(myGroupsSection.textContent).toContain('Bazy Danych');
  });

  it('hides a visible group and shows all-groups-hidden message when none remain visible', async () => {
    mockUseAppRole.mockReturnValue({ role: APP_ROLE.LECTURER });
    mockUseSessionOptional.mockReturnValue({ role: APP_ROLE.LECTURER });
    mockFetchGroupsCatalog.mockResolvedValue({
      myGroups: [VISIBLE_GROUP],
      otherGroups: [],
    });

    await renderGroupsList();

    const menuTrigger = container.querySelector('.group-card__menu-trigger');
    await click(menuTrigger);
    await click(container.querySelector('[role="menuitem"]'));

    expect(mockSetGroupHidden).toHaveBeenCalledWith('100001', true);
    expect(container.textContent).toContain('Wszystkie Twoje grupy są ukryte.');
    const toggle = container.querySelector('.groups-list__hidden-toggle');
    expect(toggle).not.toBeNull();
    expect(toggle.textContent).toContain('Ukryte grupy (1)');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('filters hidden groups by search query and shows alert on API error', async () => {
    mockSetGroupHidden.mockResolvedValueOnce({ ok: false, error: 'Serwer niedostępny' });
    await renderGroupsList();

    const searchInput = container.querySelector('input[type="search"], input');
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(searchInput, 'Bazy');
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });

    expect(container.querySelector('.groups-list__hidden-toggle').textContent).toContain('Ukryte grupy (1)');
    expect(container.textContent).toContain('Brak przypisanych grup pasujących do wyszukiwania.');

    await click(container.querySelector('.groups-list__hidden-toggle'));
    const hiddenPanel = container.querySelector('#groups-list-hidden-panel');
    await click(hiddenPanel.querySelector('.group-card__menu-trigger'));
    await click(hiddenPanel.querySelector('[role="menuitem"]'));

    const alert = container.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert.textContent).toContain('Serwer niedostępny');
    expect(container.querySelector('#groups-list-hidden-panel').textContent).toContain('Bazy Danych');
  });

  it('does not render hidden groups section for admin role', async () => {
    mockUseAppRole.mockReturnValue({ role: APP_ROLE.ADMIN });
    mockUseSessionOptional.mockReturnValue({ role: APP_ROLE.ADMIN });
    mockFetchGroupsCatalog.mockResolvedValue({
      myGroups: [VISIBLE_GROUP, HIDDEN_GROUP],
      otherGroups: [],
    });

    await renderGroupsList();

    expect(container.querySelector('.groups-list__hidden-section')).toBeNull();
  });
});
