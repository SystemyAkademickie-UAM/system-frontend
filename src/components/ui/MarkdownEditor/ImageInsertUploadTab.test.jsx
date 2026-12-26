/**
 * @file ImageInsertUploadTab.test.jsx
 * @description Tests for the upload tab of the image dialog: usage bar, client-side checks,
 * successful upload with insertion and every typed upload error.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const languageState = vi.hoisted(() => ({ current: 'polish' }));

vi.mock('../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => languageState.current,
}));

vi.mock('../../../services/driveUpload.api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getStorageUsage: vi.fn(),
  uploadEntryImage: vi.fn(),
}));

import { DriveUploadError, getStorageUsage, uploadEntryImage } from '../../../services/driveUpload.api.js';
import ImageInsertDialog from './ImageInsertDialog.jsx';

const DRIVE_REF = '550e8400-e29b-41d4-a716-446655440000';
const MB = 1024 * 1024;
const OBJECT_URL = 'blob:app.example.test/preview';

const usageAt = (usedMb, overrides = {}) => ({
  quotaBytes: 100 * MB,
  usedBytes: usedMb * MB,
  availableBytes: (100 - usedMb) * MB,
  usagePercent: usedMb,
  maxFileSizeBytes: 4 * MB,
  entryImageMaxFileBytes: 10 * MB,
  entryImageMaxDimension: 1600,
  ...overrides,
});

const imageFile = (name = 'wykres.png', type = 'image/png', size = 1000) => {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

describe('ImageInsertDialog upload tab', () => {
  let container;
  let root;
  let onInsert;
  let onClose;

  const body = () => document.body;
  const byText = (text) => Array.from(body().querySelectorAll('button')).find((button) => button.textContent === text);

  const panelButton = (text) => Array.from(body().querySelectorAll('[role="tabpanel"] button')).find((button) => button.textContent === text);

  const flush = async () => {
    await act(async () => {
      await Promise.resolve();
    });
  };

  const click = async (element) => {
    await act(async () => {
      element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
  };

  const setAlt = (value) => {
    const input = body().querySelector('#markdown-image-alt');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    act(() => {
      setter.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };

  const pickFile = async (file) => {
    const input = body().querySelector('[data-testid="image-upload-input"]');
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    await act(async () => {
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  };

  const openUploadTab = async (props = {}) => {
    await act(async () => {
      root.render(createElement(ImageInsertDialog, { isOpen: true, onClose, onInsert, ...props }));
    });
    await click(body().querySelector('#markdown-image-tab-upload'));
    await flush();
  };

  const errorText = () => body().querySelector('[data-testid="image-upload-error"]')?.textContent ?? null;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    languageState.current = 'polish';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    onInsert = vi.fn();
    onClose = vi.fn();
    vi.clearAllMocks();
    getStorageUsage.mockResolvedValue(usageAt(42));
    URL.createObjectURL = vi.fn(() => OBJECT_URL);
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('adds a "Prześlij plik" tab after "Z internetu"', async () => {
    await openUploadTab();
    const tabs = Array.from(body().querySelectorAll('[role="tab"]')).map((tab) => tab.textContent);
    expect(tabs).toEqual(['Z internetu', 'Prześlij plik']);
  });

  describe('usage bar', () => {
    it('shows used and total space with the percentage', async () => {
      await openUploadTab();
      expect(body().querySelector('[data-testid="storage-usage"]').textContent).toContain('Wykorzystano 42 MB z 100 MB (42%)');
      expect(body().querySelector('[role="progressbar"]').getAttribute('aria-valuenow')).toBe('42');
      expect(body().querySelector('[data-testid="storage-usage-warning"]')).toBeNull();
    });

    it('is written in English when the language is english', async () => {
      languageState.current = 'english';
      await openUploadTab();
      expect(body().querySelector('[data-testid="storage-usage"]').textContent).toContain('Used 42 MB of 100 MB (42%)');
    });

    it.each([
      [89, false],
      [90, true],
      [97, true],
    ])('at %s%% the warning is visible: %s', async (percent, isWarningVisible) => {
      getStorageUsage.mockResolvedValue(usageAt(percent));
      await openUploadTab();
      expect(body().querySelector('[data-testid="storage-usage-warning"]') !== null).toBe(isWarningVisible);
    });
  });

  describe('successful upload', () => {
    beforeEach(() => {
      uploadEntryImage.mockResolvedValue({ driveRef: DRIVE_REF, size: 420 * 1024, originalSize: Math.round(3.1 * MB), width: 1600, height: 900 });
    });

    it('previews the file, uploads it, shows the savings, refreshes usage and inserts drive:<uuid> with the alt text', async () => {
      await openUploadTab();
      const file = imageFile();
      await pickFile(file);

      expect(body().querySelector('[data-testid="image-insert-preview"] img').getAttribute('src')).toBe(OBJECT_URL);
      expect(URL.createObjectURL).toHaveBeenCalledWith(file);
      expect(byText('Wstaw').disabled).toBe(true);

      setAlt('Wykres wyników');
      getStorageUsage.mockResolvedValue(usageAt(43));
      await click(byText('Prześlij'));
      await flush();

      expect(uploadEntryImage).toHaveBeenCalledWith(file, undefined);
      expect(body().querySelector('[data-testid="image-upload-result"]').textContent).toContain('Zoptymalizowano: 3,1 MB → 420 KB');
      expect(getStorageUsage).toHaveBeenCalledTimes(2);
      expect(body().querySelector('[data-testid="storage-usage"]').textContent).toContain('Wykorzystano 43 MB z 100 MB (43%)');

      await click(byText('Wstaw'));
      expect(onInsert).toHaveBeenCalledTimes(1);
      expect(onInsert).toHaveBeenCalledWith({ alt: 'Wykres wyników', src: `drive:${DRIVE_REF}` });
    });

    it('shows the savings in English', async () => {
      languageState.current = 'english';
      await openUploadTab();
      await pickFile(imageFile());
      await click(panelButton('Upload'));
      await flush();
      expect(body().querySelector('[data-testid="image-upload-result"]').textContent).toContain('Optimized: 3.1 MB → 420 KB');
    });

    it('disables the controls and refuses to close while the upload is running', async () => {
      let finishUpload;
      uploadEntryImage.mockReturnValue(new Promise((resolve) => { finishUpload = resolve; }));
      await openUploadTab();
      await pickFile(imageFile());
      await click(byText('Prześlij'));

      expect(byText('Przesyłanie…').disabled).toBe(true);
      expect(byText('Wstaw').disabled).toBe(true);
      expect(body().querySelector('[aria-label="Zamknij"]')).toBeNull();

      await act(async () => {
        finishUpload({ driveRef: DRIVE_REF, size: 1, originalSize: 2, width: 1, height: 1 });
      });
      expect(byText('Wstaw').disabled).toBe(false);
    });

    it('revokes the preview URL when another file is chosen and when the dialog closes', async () => {
      await openUploadTab();
      await pickFile(imageFile('a.png'));
      expect(URL.revokeObjectURL).not.toHaveBeenCalled();

      await pickFile(imageFile('b.png'));
      expect(URL.revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL);

      URL.revokeObjectURL.mockClear();
      act(() => {
        root.unmount();
      });
      expect(URL.revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL);
      root = createRoot(container);
    });

    it('accepts a dropped file', async () => {
      await openUploadTab();
      const file = imageFile('drop.gif', 'image/gif');
      const dropzone = body().querySelector('[data-testid="image-upload-dropzone"]');
      const event = new Event('drop', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'dataTransfer', { value: { files: [file] } });
      await act(async () => {
        dropzone.dispatchEvent(event);
      });

      expect(body().querySelector('[data-testid="image-insert-preview"]').textContent).toContain('drop.gif');
      expect(byText('Prześlij')).toBeDefined();
    });

    it('accepts an image pasted from the clipboard', async () => {
      await openUploadTab();
      const file = imageFile('image.png');
      const event = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'clipboardData', { value: { files: [file] } });
      await act(async () => {
        body().querySelector('#markdown-image-alt').dispatchEvent(event);
      });

      expect(body().querySelector('[data-testid="image-insert-preview"]').textContent).toContain('image.png');
    });
  });

  describe('client-side checks', () => {
    it('rejects an SVG without uploading it', async () => {
      await openUploadTab();
      await pickFile(imageFile('logo.svg', 'image/svg+xml'));

      expect(errorText()).toContain('Ten typ pliku nie jest obsługiwany');
      expect(body().querySelector('input[type="file"]').getAttribute('accept')).not.toContain('svg');
      expect(byText('Prześlij')).toBeUndefined();
      expect(uploadEntryImage).not.toHaveBeenCalled();
    });

    it('accepts an image between the banner limit and the shared file limit', async () => {
      await openUploadTab();
      await pickFile(imageFile('wide.png', 'image/png', 5 * MB));

      expect(errorText()).toBeNull();
      expect(byText('Prześlij')).toBeDefined();
    });

    it('rejects a file over entryImageMaxFileBytes and shows the shared limit', async () => {
      await openUploadTab();
      await pickFile(imageFile('big.png', 'image/png', 11 * MB));

      expect(errorText()).toContain('Plik jest za duży (limit: 10 MB)');
      expect(uploadEntryImage).not.toHaveBeenCalled();
      expect(byText('Wstaw').disabled).toBe(true);
    });

    it('blocks the upload when no space is available at all', async () => {
      getStorageUsage.mockResolvedValue(usageAt(100));
      await openUploadTab();
      await pickFile(imageFile());

      expect(errorText()).toContain('Brak miejsca w przestrzeni dyskowej organizacji (zajęte 100 z 100 MB)');
      expect(uploadEntryImage).not.toHaveBeenCalled();
    });

    it('still tries the upload when little space is left (the file shrinks after optimization)', async () => {
      getStorageUsage.mockResolvedValue(usageAt(99, { availableBytes: 100 }));
      uploadEntryImage.mockResolvedValue({ driveRef: DRIVE_REF, size: 50, originalSize: 1000, width: 1, height: 1 });
      await openUploadTab();
      await pickFile(imageFile());
      await click(byText('Prześlij'));

      expect(uploadEntryImage).toHaveBeenCalledTimes(1);
    });
  });

  describe('upload errors', () => {
    const QUOTA_DETAILS = { quotaBytes: 100 * MB, usedBytes: 99 * MB };

    it.each([
      ['storage_quota_exceeded', QUOTA_DETAILS, 'Brak miejsca w przestrzeni dyskowej organizacji (zajęte 99 z 100 MB). Poproś administratora o zwolnienie miejsca.'],
      ['unsupported_image_type', {}, 'Ten typ pliku nie jest obsługiwany. Wybierz obraz PNG, JPEG, GIF lub WebP.'],
      ['image_dimensions_too_large', {}, 'Obraz ma zbyt wiele pikseli. Zmniejsz jego wymiary i spróbuj ponownie.'],
      ['image_too_many_frames', {}, 'Animacja ma zbyt wiele klatek. Skróć ją i spróbuj ponownie.'],
      ['too_large', {}, 'Plik jest za duży (limit: 10 MB). Wybierz mniejszy obraz.'],
      ['forbidden', {}, 'Obrazy do wpisów mogą przesyłać tylko osoby prowadzące.'],
      ['network', {}, 'Nie udało się przesłać pliku. Sprawdź połączenie z internetem i spróbuj ponownie.'],
      ['unknown', {}, 'Nie udało się przesłać obrazu. Spróbuj ponownie.'],
    ])('%s shows its message and inserts nothing', async (code, details, message) => {
      uploadEntryImage.mockRejectedValue(new DriveUploadError(code, details));
      await openUploadTab();
      await pickFile(imageFile());
      await click(byText('Prześlij'));
      await flush();

      expect(errorText()).toContain(message);
      expect(byText('Wstaw').disabled).toBe(true);
      expect(body().querySelector('[data-testid="image-upload-result"]')).toBeNull();
      expect(onInsert).not.toHaveBeenCalled();
    });

    it('has English messages too (quota)', async () => {
      languageState.current = 'english';
      uploadEntryImage.mockRejectedValue(new DriveUploadError('storage_quota_exceeded', QUOTA_DETAILS));
      await openUploadTab();
      await pickFile(imageFile());
      await click(panelButton('Upload'));
      await flush();

      expect(errorText()).toContain('Your organization is out of disk space (99 of 100 MB used). Ask an administrator to free up space.');
    });

    it('offers "Spróbuj ponownie" after a network error and succeeds on retry', async () => {
      uploadEntryImage
        .mockRejectedValueOnce(new DriveUploadError('network'))
        .mockResolvedValueOnce({ driveRef: DRIVE_REF, size: 1024, originalSize: 2048, width: 1, height: 1 });
      await openUploadTab();
      await pickFile(imageFile());
      await click(byText('Prześlij'));
      await flush();

      await click(byText('Spróbuj ponownie'));
      await flush();

      expect(uploadEntryImage).toHaveBeenCalledTimes(2);
      expect(errorText()).toBeNull();
      expect(byText('Wstaw').disabled).toBe(false);
    });

    it('does not offer a retry for a permanent error', async () => {
      uploadEntryImage.mockRejectedValue(new DriveUploadError('unsupported_image_type'));
      await openUploadTab();
      await pickFile(imageFile());
      await click(byText('Prześlij'));
      await flush();

      expect(byText('Spróbuj ponownie')).toBeUndefined();
    });
  });

  describe('group quota', () => {
    const GROUP_ID = 100012;
    const GROUP_QUOTA_BYTES = 50 * MB;

    const groupUsageAt = (usedMb) => usageAt(usedMb, {
      quotaBytes: GROUP_QUOTA_BYTES,
      usedBytes: usedMb * MB,
      availableBytes: (50 - usedMb) * MB,
      usagePercent: (usedMb / 50) * 100,
      maxFileSizeBytes: 10 * MB,
      entryImageMaxFileBytes: 10 * MB,
    });

    it('shows the same group quota bar and 10 MB / 50 MB limits', async () => {
      getStorageUsage.mockResolvedValue(groupUsageAt(4));
      await openUploadTab({ groupId: GROUP_ID });

      expect(getStorageUsage).toHaveBeenCalledWith(GROUP_ID);
      expect(body().querySelector('[data-testid="storage-usage"]').textContent).toContain('Wykorzystano 4 MB z 50 MB (8%)');
      expect(body().textContent).toContain('Maksymalny rozmiar pliku: 10 MB. Limit grupy: 50 MB.');
    });

    it('shows the group limits in English', async () => {
      languageState.current = 'english';
      getStorageUsage.mockResolvedValue(groupUsageAt(4));
      await openUploadTab({ groupId: GROUP_ID });

      expect(body().querySelector('[data-testid="storage-usage"]').textContent).toContain('Used 4 MB of 50 MB (8%)');
      expect(body().textContent).toContain('Maximum file size: 10 MB. Group quota: 50 MB.');
    });

    it('sends groupId with the entry-image upload and refreshes group usage', async () => {
      getStorageUsage.mockResolvedValue(groupUsageAt(4));
      uploadEntryImage.mockResolvedValue({ driveRef: DRIVE_REF, size: 420 * 1024, originalSize: Math.round(3.1 * MB), width: 1600, height: 900 });
      await openUploadTab({ groupId: GROUP_ID });
      const file = imageFile();
      await pickFile(file);
      getStorageUsage.mockResolvedValue(groupUsageAt(5));
      await click(byText('Prześlij'));
      await flush();

      expect(uploadEntryImage).toHaveBeenCalledWith(file, GROUP_ID);
      expect(getStorageUsage).toHaveBeenCalledWith(GROUP_ID);
      expect(body().querySelector('[data-testid="storage-usage"]').textContent).toContain('Wykorzystano 5 MB z 50 MB (10%)');
    });
  });
});
