import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./api-client.js', () => ({
  getJson: vi.fn(),
  postJson: vi.fn(),
  patchJson: vi.fn(),
  deleteJson: vi.fn(),
}));

import {
  deleteJson,
  getJson,
  patchJson,
  postJson,
} from './api-client.js';
import {
  createOrganizationAccount,
  StorageFileInUseError,
  deleteOrganizationAccount,
  deleteOrganizationStorageFile,
  getOrganizationDashboard,
  getOrganizationStorage,
  listManageableOrganizations,
  listOrganizationAccounts,
  updateOrganizationAccount,
} from './organizationAdmin.api.js';

describe('organizationAdmin.api', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls getOrganizationDashboard with correct endpoint', async () => {
    getJson.mockResolvedValue({ ok: true, data: { organization: { id: 1 } } });

    const result = await getOrganizationDashboard(1);

    expect(getJson).toHaveBeenCalledWith('/admin/organizations/1/dashboard');
    expect(result).toEqual({ organization: { id: 1 } });
  });

  it('calls getOrganizationStorage with correct endpoint', async () => {
    getJson.mockResolvedValue({ ok: true, data: { quotaBytes: 104857600 } });

    const result = await getOrganizationStorage(2);

    expect(getJson).toHaveBeenCalledWith('/admin/organizations/2/storage');
    expect(result).toEqual({ quotaBytes: 104857600 });
  });

  it('throws an error with backend message on failure', async () => {
    getJson.mockResolvedValue({
      ok: false,
      data: { message: 'Organization 99 not found' },
    });

    await expect(getOrganizationDashboard(99)).rejects.toThrow('Organization 99 not found');
  });

  it('calls listManageableOrganizations', async () => {
    getJson.mockResolvedValue({ ok: true, data: [{ id: 1, name: 'UAM' }] });

    const result = await listManageableOrganizations();

    expect(getJson).toHaveBeenCalledWith('/admin/manageable-organizations');
    expect(result).toEqual([{ id: 1, name: 'UAM' }]);
  });

  describe('deleteOrganizationStorageFile', () => {
    const REF = '11111111-1111-4111-8111-111111111111';

    it('calls the delete endpoint without force by default', async () => {
      deleteJson.mockResolvedValue({ ok: true, status: 200, data: { ref: REF, releasedBytes: 10, usage: {} } });

      const result = await deleteOrganizationStorageFile(3, REF);

      expect(deleteJson).toHaveBeenCalledWith(`/admin/organizations/3/storage/files/${REF}`);
      expect(result.releasedBytes).toBe(10);
    });

    it('adds ?force=true when forced', async () => {
      deleteJson.mockResolvedValue({ ok: true, status: 200, data: { ref: REF, releasedBytes: 0, usage: {} } });

      await deleteOrganizationStorageFile(3, REF, { force: true });

      expect(deleteJson).toHaveBeenCalledWith(`/admin/organizations/3/storage/files/${REF}?force=true`);
    });

    it('throws StorageFileInUseError with the groups on 409 file_in_use', async () => {
      deleteJson.mockResolvedValue({
        ok: false,
        status: 409,
        data: { code: 'file_in_use', groups: [{ id: 1, name: 'Algorytmy' }] },
      });

      const failure = await deleteOrganizationStorageFile(3, REF).catch((error) => error);

      expect(failure).toBeInstanceOf(StorageFileInUseError);
      expect(failure.groups).toEqual([{ id: 1, name: 'Algorytmy' }]);
    });

    it('throws the backend message for other failures', async () => {
      deleteJson.mockResolvedValue({ ok: false, status: 404, data: { message: 'File not found' } });

      await expect(deleteOrganizationStorageFile(3, REF)).rejects.toThrow('File not found');
    });
  });
});
