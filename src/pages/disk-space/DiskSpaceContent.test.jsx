import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../context/SessionContext.jsx', () => ({
  useSession: () => ({ user: { organizationId: 1 } }),
}));

vi.mock('../../services/organizationAdmin.api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  listManageableOrganizations: vi.fn(),
  getOrganizationStorage: vi.fn(),
  deleteOrganizationStorageFile: vi.fn(),
}));

vi.mock('../../services/groupAttachments.api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  listAdminOrganizationGroupStorage: vi.fn(),
  getAdminGroupStorageDetail: vi.fn(),
  deleteAdminGroupAttachment: vi.fn(),
  cleanAdminGroupStorage: vi.fn(),
}));

import { ToastProvider } from '../../components/ui/Toast/Toast.jsx';
import {
  StorageFileInUseError,
  deleteOrganizationStorageFile,
  getOrganizationStorage,
  listManageableOrganizations,
} from '../../services/organizationAdmin.api.js';
import {
  cleanAdminGroupStorage,
  deleteAdminGroupAttachment,
  getAdminGroupStorageDetail,
  listAdminOrganizationGroupStorage,
} from '../../services/groupAttachments.api.js';
import DiskSpaceContent from './DiskSpaceContent.jsx';

const FIRST_REF = '11111111-1111-4111-8111-111111111111';
const SECOND_REF = '22222222-2222-4222-8222-222222222222';

const MOCK_STORAGE = {
  organizationId: 1,
  organizationName: 'Wydział Matematyki i Informatyki UAM',
  folderPath: 'storage/drive/1',
  quotaBytes: 104857600, // 100 MB
  usedBytes: 10485760,  // 10 MB
  availableBytes: 94371840,
  usagePercent: 10.0,
  fileCount: 2,
  serverTotalPoolBytes: 5368709120,
  maxFileSizeBytes: 4194304,
  estimatedMaxBanners: 25,
  files: [
    {
      ref: '11111111-1111-4111-8111-111111111111',
      fileName: '11111111-1111-4111-8111-111111111111',
      size: 2097152, // 2 MB
      mimeType: 'image/png',
      createdAt: '2026-11-15T14:00:00.000Z',
      groupId: 10,
      groupName: 'Algorytmy Zaawansowane',
      subjectName: 'Informatyka',
      lecturerName: 'Tomasz Lis',
      lecturerEmail: 'tlis@amu.edu.pl',
      downloadUrl: '/api/drive/11111111-1111-4111-8111-111111111111?organizationId=1',
      usedInEntries: 3,
      usedAsBanner: false,
    },
    {
      ref: '22222222-2222-4222-8222-222222222222',
      fileName: '22222222-2222-4222-8222-222222222222',
      size: 1048576, // 1 MB
      mimeType: 'image/jpeg',
      createdAt: '2026-11-16T10:00:00.000Z',
      groupId: 11,
      groupName: 'Bazy Danych',
      subjectName: 'Informatyka',
      lecturerName: 'Anna Kowalska',
      lecturerEmail: 'akowalska@amu.edu.pl',
      downloadUrl: '/api/drive/22222222-2222-4222-8222-222222222222?organizationId=1',
      usedInEntries: 0,
      usedAsBanner: true,
    },
  ],
};

describe('DiskSpaceContent', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
    listManageableOrganizations.mockResolvedValue([
      { id: 1, name: 'Wydział Matematyki i Informatyki UAM', loginMethod: 'saml' },
    ]);
    listAdminOrganizationGroupStorage.mockResolvedValue({
      organization: { quotaBytes: 104857600, usedBytes: 10485760 },
      groups: [],
    });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderComponent() {
    await act(async () => {
      root.render(
        createElement(
          MemoryRouter,
          { initialEntries: ['/disk-space'] },
          createElement(ToastProvider, null, createElement(DiskSpaceContent)),
        ),
      );
    });
  }

  it('renders disk space KPI metrics, folder path, and stored banners table in Polish', async () => {
    getOrganizationStorage.mockResolvedValue(MOCK_STORAGE);
    await renderComponent();

    expect(container.textContent).toContain('Zarządzanie przestrzenią dyskową');
    expect(container.textContent).toContain('10.00 MB');
    expect(container.textContent).toContain('100.00 MB');
    expect(container.textContent).toContain('storage/drive/1');
    expect(container.textContent).toContain('Algorytmy Zaawansowane');
    expect(container.textContent).toContain('Tomasz Lis');
    expect(container.textContent).toContain('Bazy Danych');
    expect(container.textContent).toContain('Anna Kowalska');
    expect(container.textContent).toContain('Otwórz podgląd');
  });

  it('filters file list by search query', async () => {
    getOrganizationStorage.mockResolvedValue(MOCK_STORAGE);
    await renderComponent();

    const searchInput = container.querySelector('.disk-space-search-input');
    expect(searchInput).not.toBeNull();

    await act(async () => {
      const nativeSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value',
      ).set;
      nativeSetter.call(searchInput, 'Bazy Danych');
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });

    expect(container.textContent).toContain('Bazy Danych');
    expect(container.textContent).not.toContain('Algorytmy Zaawansowane');
  });

  it('renders English labels when language is set to english', async () => {
    document.cookie = 'CURRENTLANGUAGE=english';
    getOrganizationStorage.mockResolvedValue(MOCK_STORAGE);
    await renderComponent();

    expect(container.textContent).toContain('Disk Space Management');
    expect(container.textContent).toContain('Used space');
    expect(container.textContent).toContain('Allocated quota');
    expect(container.textContent).toContain('Available space');
    expect(container.textContent).toContain('Uploaded banners & files');
    expect(container.textContent).toContain('Open preview');
  });

  describe('file deletion', () => {
    const FIRST_FILE_ROW = 1; // the list is sorted newest first
    const REMAINING_STORAGE = { ...MOCK_STORAGE, files: [MOCK_STORAGE.files[1]] };

    const click = async (element) => {
      await act(async () => {
        element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
    };

    const buttonByText = (scope, text) => Array.from(scope.querySelectorAll('button')).find((button) => button.textContent === text);
    const confirmPanel = () => container.querySelector('[data-testid="disk-space-confirm"]');

    const openDeleteConfirmForRow = async (rowIndex) => {
      const row = container.querySelectorAll('.disk-space-files-card tbody tr')[rowIndex];
      await click(row.querySelector('[aria-label="Więcej opcji"]'));
      await click(document.body.querySelector('[role="menuitem"]'));
    };

    beforeEach(() => {
      getOrganizationStorage.mockResolvedValue(MOCK_STORAGE);
    });

    it('shows "used in N entries" and "group banner" badges from the DTO', async () => {
      await renderComponent();
      const rows = container.querySelectorAll('.disk-space-files-card tbody tr');
      // Newest first: the second file is the first row.
      expect(rows[1].textContent).toContain('Użyty w 3 wpisach');
      expect(rows[1].textContent).not.toContain('Baner grupy');
      expect(rows[0].textContent).toContain('Baner grupy');
      expect(rows[0].textContent).not.toContain('wpisach');
    });

    it('confirms, deletes, refreshes the list and reports the released space and new usage', async () => {
      deleteOrganizationStorageFile.mockResolvedValue({
        ref: FIRST_REF,
        releasedBytes: 2516582,
        usage: { quotaBytes: 104857600, usedBytes: 41943040 },
      });
      await renderComponent();
      getOrganizationStorage.mockResolvedValue(REMAINING_STORAGE);

      await openDeleteConfirmForRow(FIRST_FILE_ROW);
      expect(deleteOrganizationStorageFile).not.toHaveBeenCalled();
      expect(confirmPanel().textContent).toContain(FIRST_REF);
      expect(confirmPanel().textContent).toContain('Obrazy we wpisach zostaną zastąpione informacją o braku pliku');

      await click(buttonByText(confirmPanel(), 'Usuń'));

      expect(deleteOrganizationStorageFile).toHaveBeenCalledTimes(1);
      expect(deleteOrganizationStorageFile).toHaveBeenCalledWith(1, FIRST_REF, { force: false });
      expect(getOrganizationStorage).toHaveBeenCalledTimes(2);
      expect(container.querySelectorAll('.disk-space-files-card tbody tr').length).toBe(1);
      expect(confirmPanel()).toBeNull();
      expect(document.body.textContent).toContain('Zwolniono 2,4 MB; zajęte 40 z 100 MB');
    });

    it('lists the groups on 409 file_in_use and deletes with force=true after "Usuń mimo to"', async () => {
      deleteOrganizationStorageFile
        .mockRejectedValueOnce(new StorageFileInUseError([{ id: 10, name: 'Algorytmy Zaawansowane' }]))
        .mockResolvedValueOnce({ ref: FIRST_REF, releasedBytes: 2097152, usage: { quotaBytes: 104857600, usedBytes: 8388608 } });
      await renderComponent();

      await openDeleteConfirmForRow(FIRST_FILE_ROW);
      await click(buttonByText(confirmPanel(), 'Usuń'));

      expect(deleteOrganizationStorageFile).toHaveBeenLastCalledWith(1, FIRST_REF, { force: false });
      expect(getOrganizationStorage).toHaveBeenCalledTimes(1);
      expect(confirmPanel().textContent).toContain('Algorytmy Zaawansowane');

      await click(buttonByText(confirmPanel(), 'Usuń mimo to'));

      expect(deleteOrganizationStorageFile).toHaveBeenCalledTimes(2);
      expect(deleteOrganizationStorageFile).toHaveBeenLastCalledWith(1, FIRST_REF, { force: true });
      expect(getOrganizationStorage).toHaveBeenCalledTimes(2);
      expect(document.body.textContent).toContain('Zwolniono 2 MB; zajęte 8 z 100 MB');
    });

    it('deletes the selected files one by one and shows a single summary toast', async () => {
      deleteOrganizationStorageFile
        .mockResolvedValueOnce({ ref: SECOND_REF, releasedBytes: 1048576, usage: { quotaBytes: 104857600, usedBytes: 9437184 } })
        .mockResolvedValueOnce({ ref: FIRST_REF, releasedBytes: 2097152, usage: { quotaBytes: 104857600, usedBytes: 8388608 } });
      await renderComponent();

      expect(buttonByText(container, 'Usuń zaznaczone (2)')).toBeUndefined();
      await click(container.querySelector('input[aria-label="Zaznacz wszystkie pliki"]'));
      await click(buttonByText(container, 'Usuń zaznaczone (2)'));
      expect(confirmPanel().textContent).toContain('zaznaczone pliki (2)');

      await click(buttonByText(confirmPanel(), 'Usuń'));

      expect(deleteOrganizationStorageFile.mock.calls.map((call) => call[1])).toEqual([SECOND_REF, FIRST_REF]);
      const toasts = document.body.querySelectorAll('.maq-toast');
      expect(toasts.length).toBe(1);
      expect(toasts[0].textContent).toContain('Usunięto 2 z 2 plików. Zwolniono 3 MB; zajęte 8 z 100 MB');
    });
  });

  describe('group attachments storage', () => {
    const GROUP_ID = 10;
    const ATTACHMENT_ID = '3f2b8c1e-9d4a-4e6b-8a1f-0c5d7e9b2a41';
    const GROUPS_STORAGE = {
      organization: { quotaBytes: 104857600, usedBytes: 10485760 },
      groups: [
        {
          groupId: GROUP_ID,
          name: 'Algorytmy Zaawansowane',
          lecturerName: 'Tomasz Lis',
          attachmentBytes: 4096,
          attachmentCount: 1,
          groupQuotaBytes: 52428800,
        },
      ],
    };
    const GROUP_DETAIL = {
      groupId: GROUP_ID,
      name: 'Algorytmy Zaawansowane',
      lecturerName: 'Tomasz Lis',
      attachmentBytes: 4096,
      attachmentCount: 1,
      groupQuotaBytes: 52428800,
      files: [
        {
          id: ATTACHMENT_ID,
          originalFilename: 'notes.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 4096,
          createdAt: '2026-12-01T10:00:00.000Z',
          uploaderUserId: 7,
          uploaderName: 'Tomasz Lis',
        },
      ],
    };

    const click = async (element) => {
      await act(async () => {
        element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
    };
    const buttonByText = (scope, text) => Array.from(scope.querySelectorAll('button')).find((button) => button.textContent === text);

    beforeEach(() => {
      getOrganizationStorage.mockResolvedValue(MOCK_STORAGE);
      listAdminOrganizationGroupStorage.mockResolvedValue(GROUPS_STORAGE);
      getAdminGroupStorageDetail.mockResolvedValue(GROUP_DETAIL);
    });

    it('lists per-group attachment usage and expands the file list', async () => {
      await renderComponent();
      const section = container.querySelector('[data-testid="group-attachments-storage"]');
      expect(section).not.toBeNull();
      expect(section.textContent).toContain('Załączniki grup (pliki z wpisów)');
      expect(section.textContent).toContain('Algorytmy Zaawansowane');
      expect(section.textContent).toContain('Tomasz Lis');

      await click(buttonByText(section, 'Pokaż pliki'));
      expect(getAdminGroupStorageDetail).toHaveBeenCalledWith(1, GROUP_ID);
      expect(section.textContent).toContain('notes.pdf');
      expect(section.textContent).toContain('application/pdf');
    });

    it('deletes one group attachment and refreshes storage', async () => {
      deleteAdminGroupAttachment.mockResolvedValue({ releasedBytes: 4096, usedBytes: 0 });
      await renderComponent();
      const section = container.querySelector('[data-testid="group-attachments-storage"]');
      await click(buttonByText(section, 'Pokaż pliki'));
      getAdminGroupStorageDetail.mockResolvedValue({ ...GROUP_DETAIL, files: [], attachmentCount: 0, attachmentBytes: 0 });
      listAdminOrganizationGroupStorage.mockResolvedValue({
        ...GROUPS_STORAGE,
        groups: [{ ...GROUPS_STORAGE.groups[0], attachmentCount: 0, attachmentBytes: 0 }],
      });

      await click(buttonByText(section, 'Usuń'));
      expect(section.textContent).toContain('Czy na pewno usunąć');
      await click(buttonByText(section, 'Usuń plik'));

      expect(deleteAdminGroupAttachment).toHaveBeenCalledWith(1, GROUP_ID, ATTACHMENT_ID);
      expect(getOrganizationStorage.mock.calls.length).toBeGreaterThan(1);
      expect(listAdminOrganizationGroupStorage.mock.calls.length).toBeGreaterThan(1);
    });

    it('bulk-cleans a group after confirmation and refreshes storage', async () => {
      cleanAdminGroupStorage.mockResolvedValue({ deletedCount: 1, releasedBytes: 4096 });
      await renderComponent();
      const section = container.querySelector('[data-testid="group-attachments-storage"]');
      listAdminOrganizationGroupStorage.mockResolvedValue({
        ...GROUPS_STORAGE,
        groups: [{ ...GROUPS_STORAGE.groups[0], attachmentCount: 0, attachmentBytes: 0 }],
      });

      await click(buttonByText(section, 'Wyczyść grupę'));
      expect(section.textContent).toContain('Algorytmy Zaawansowane');
      expect(section.textContent).toContain('Banery grup pozostaną nietknięte');
      await click(buttonByText(section, 'Wyczyść'));

      expect(cleanAdminGroupStorage).toHaveBeenCalledWith(1, GROUP_ID);
      expect(getOrganizationStorage.mock.calls.length).toBeGreaterThan(1);
      expect(listAdminOrganizationGroupStorage.mock.calls.length).toBeGreaterThan(1);
    });
  });
});
