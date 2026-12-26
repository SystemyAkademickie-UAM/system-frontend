/**
 * @file FileAttachmentDialog.test.jsx
 * @description Group attachment dialog: quota bar, upload, reuse, delete and mapped errors.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => 'polish',
}));

vi.mock('../../../services/groupAttachments.api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  listGroupAttachments: vi.fn(),
  uploadGroupAttachment: vi.fn(),
  deleteGroupAttachment: vi.fn(),
}));

import {
  GroupAttachmentError,
  deleteGroupAttachment,
  listGroupAttachments,
  uploadGroupAttachment,
} from '../../../services/groupAttachments.api.js';
import FileAttachmentDialog from './FileAttachmentDialog.jsx';

const GROUP_ID = 12;
const ATTACHMENT_ID = '3f2b8c1e-9d4a-4e6b-8a1f-0c5d7e9b2a41';
const ATTACHMENT_PATH = `/attachments/${ATTACHMENT_ID}`;

const LIST_PAYLOAD = {
  items: [
    {
      id: ATTACHMENT_ID,
      groupId: GROUP_ID,
      originalFilename: 'notes.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2048,
      createdAt: '2026-12-01T10:00:00.000Z',
      uploaderUserId: 7,
      url: ATTACHMENT_PATH,
      markdown: `[notes.pdf](${ATTACHMENT_PATH})`,
    },
  ],
  usedBytes: 2048,
  quotaBytes: 52428800,
  fileCount: 1,
  maxFileBytes: 10485760,
};

describe('FileAttachmentDialog', () => {
  let container;
  let root;
  let onInsert;
  let onClose;

  const dialog = () => document.body.querySelector('[role="dialog"]');
  const buttonByText = (text) => Array.from(dialog().querySelectorAll('button')).find((button) => button.textContent === text);

  const renderDialog = async () => {
    await act(async () => {
      root.render(createElement(FileAttachmentDialog, {
        isOpen: true,
        groupId: GROUP_ID,
        onClose,
        onInsert,
      }));
    });
  };

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    onInsert = vi.fn();
    onClose = vi.fn();
    vi.clearAllMocks();
    listGroupAttachments.mockResolvedValue(LIST_PAYLOAD);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('loads attachments and renders the group quota bar', async () => {
    await renderDialog();
    expect(listGroupAttachments).toHaveBeenCalledWith(GROUP_ID);
    expect(dialog().querySelector('[data-testid="storage-usage"]')).not.toBeNull();
    expect(dialog().querySelector('[data-testid="storage-usage"]').textContent).toContain('Wykorzystano 2 KB z 50 MB');
    expect(dialog().textContent).toContain('Maksymalny rozmiar pliku: 10 MB. Limit grupy: 50 MB.');
    expect(dialog().textContent).toContain('notes.pdf');
    expect(dialog().textContent).toContain('Załączone pliki grupy');
  });

  it('uploads a file, inserts the returned markdown and closes', async () => {
    const uploaded = {
      ...LIST_PAYLOAD.items[0],
      originalFilename: 'wyklad.pdf',
      markdown: `[wyklad.pdf](${ATTACHMENT_PATH})`,
    };
    uploadGroupAttachment.mockResolvedValue(uploaded);
    await renderDialog();

    const input = dialog().querySelector('input[type="file"]');
    const file = new File(['pdf'], 'wyklad.pdf', { type: 'application/pdf' });
    await act(async () => {
      Object.defineProperty(input, 'files', { value: [file] });
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(uploadGroupAttachment).toHaveBeenCalledWith(GROUP_ID, file);
    expect(onInsert).toHaveBeenCalledWith(uploaded.markdown);
    expect(onClose).toHaveBeenCalled();
  });

  it.each([
    ['unsupported_file_type', 'SVG'],
    ['file_too_large', '10'],
    ['group_storage_quota_exceeded', '50'],
    ['storage_quota_exceeded', 'organizacji'],
    ['forbidden', 'uprawnie'],
    ['network', 'połączenie'],
    ['unknown', 'Spróbuj ponownie'],
  ])('shows a Polish error for %s', async (code, snippet) => {
    uploadGroupAttachment.mockRejectedValue(new GroupAttachmentError(code, {
      quotaBytes: 52428800,
      usedBytes: 52000000,
    }));
    await renderDialog();

    const input = dialog().querySelector('input[type="file"]');
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    await act(async () => {
      Object.defineProperty(input, 'files', { value: [file] });
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(dialog().querySelector('[role="alert"]').textContent).toContain(snippet);
    if (code === 'network' || code === 'unknown') {
      expect(buttonByText('Spróbuj ponownie')).toBeTruthy();
    }
  });

  it('inserts an existing file without uploading again', async () => {
    await renderDialog();
    await act(async () => {
      buttonByText('Wstaw link').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(uploadGroupAttachment).not.toHaveBeenCalled();
    expect(onInsert).toHaveBeenCalledWith(LIST_PAYLOAD.items[0].markdown);
    expect(onClose).toHaveBeenCalled();
  });

  it('deletes a file after confirmation and refreshes the quota', async () => {
    deleteGroupAttachment.mockResolvedValue({ releasedBytes: 2048, usedBytes: 0 });
    await renderDialog();
    listGroupAttachments.mockResolvedValue({
      ...LIST_PAYLOAD,
      items: [],
      usedBytes: 0,
      fileCount: 0,
    });

    await act(async () => {
      buttonByText('Usuń').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(dialog().textContent).toContain('Czy na pewno usunąć plik');
    expect(deleteGroupAttachment).not.toHaveBeenCalled();

    await act(async () => {
      buttonByText('Usuń plik').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(deleteGroupAttachment).toHaveBeenCalledWith(ATTACHMENT_ID);
    expect(listGroupAttachments).toHaveBeenCalledTimes(2);
    expect(dialog().textContent).not.toContain('notes.pdf');
  });
});
