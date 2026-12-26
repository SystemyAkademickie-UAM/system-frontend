/**
 * @file FileAttachmentDialog.jsx
 * @description Dialog for uploading, listing, inserting and deleting group Markdown attachments.
 */

import { useEffect, useRef, useState } from 'react';
import Modal from '../Modal/Modal.jsx';
import Button from '../Button/Button.jsx';
import LoadingSpinner from '../LoadingSpinner/LoadingSpinner.jsx';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import {
  GROUP_ATTACHMENT_ACCEPT_ATTRIBUTE,
  GROUP_ATTACHMENT_ERROR_CODE,
  GROUP_ATTACHMENT_FALLBACK_GROUP_QUOTA_BYTES,
  GROUP_ATTACHMENT_FALLBACK_MAX_FILE_BYTES,
} from '../../../constants/groupAttachment.constants.js';
import { PERCENT_FULL } from '../../../constants/driveUpload.constants.js';
import {
  GroupAttachmentError,
  deleteGroupAttachment,
  listGroupAttachments,
  uploadGroupAttachment,
} from '../../../services/groupAttachments.api.js';
import { formatStorageSize } from '../../../utils/storage/formatStorageSize.js';
import StorageUsageBar from './StorageUsageBar.jsx';
import {
  RETRYABLE_ATTACHMENT_ERROR_CODES,
  resolveAttachmentErrorMessage,
} from './groupAttachmentMessages.js';
import '../../../pages/groups/group-rewards/shared/rewardsModals.css';
import './FileAttachmentDialog.css';

const TITLE__TEXTLABEL = { polish: 'Załącz plik', english: 'Attach file' };
const LISTTITLE__TEXTLABEL = { polish: 'Załączone pliki grupy', english: 'Group attachments' };
const DROPHINT__TEXTLABEL = {
  polish: 'Przeciągnij plik tutaj lub wybierz go z dysku.',
  english: 'Drag a file here or choose one from disk.',
};
const CHOOSEFILE__TEXTLABEL = { polish: 'Wybierz plik', english: 'Choose a file' };
const LIMITS__TEXTLABEL = {
  polish: 'Maksymalny rozmiar pliku: {limit}. Limit grupy: {quota}.',
  english: 'Maximum file size: {limit}. Group quota: {quota}.',
};
const UPLOADING__TEXTLABEL = { polish: 'Przesyłanie…', english: 'Uploading…' };
const RETRY__TEXTLABEL = { polish: 'Spróbuj ponownie', english: 'Try again' };
const INSERTLINK__TEXTLABEL = { polish: 'Wstaw link', english: 'Insert link' };
const DELETE__TEXTLABEL = { polish: 'Usuń', english: 'Delete' };
const DELETECONFIRM__TEXTLABEL = {
  polish: 'Czy na pewno usunąć plik „{name}”? Istniejące linki we wpisach przestaną działać.',
  english: 'Delete “{name}”? Existing links in posts will stop working.',
};
const DELETEFILE__TEXTLABEL = { polish: 'Usuń plik', english: 'Delete file' };
const CANCEL__TEXTLABEL = { polish: 'Anuluj', english: 'Cancel' };
const EMPTYLIST__TEXTLABEL = {
  polish: 'W tej grupie nie ma jeszcze załączonych plików.',
  english: 'This group has no attached files yet.',
};
const LOADING__TEXTLABEL = { polish: 'Wczytywanie załączników…', english: 'Loading attachments…' };
const DATE_LOCALE = { polish: 'pl-PL', english: 'en-US' };

function usagePercent(usedBytes, quotaBytes) {
  if (!quotaBytes) return 0;
  return (usedBytes / quotaBytes) * PERCENT_FULL;
}

function formatCreatedAt(value, language) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(DATE_LOCALE[language] ?? DATE_LOCALE.english);
}

/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {number | string} props.groupId
 * @param {() => void} props.onClose
 * @param {(markdown: string) => void} props.onInsert
 */
export default function FileAttachmentDialog({ isOpen, groupId, onClose, onInsert }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const fileInputRef = useRef(null);
  const lastFileRef = useRef(null);
  const [listState, setListState] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const maxFileBytes = listState?.maxFileBytes ?? GROUP_ATTACHMENT_FALLBACK_MAX_FILE_BYTES;
  const quotaBytes = listState?.quotaBytes ?? GROUP_ATTACHMENT_FALLBACK_GROUP_QUOTA_BYTES;
  const usedBytes = listState?.usedBytes ?? 0;

  const refreshList = async () => {
    const payload = await listGroupAttachments(groupId);
    setListState(payload);
    return payload;
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;
    setError(null);
    setPendingDelete(null);
    setIsLoading(true);
    listGroupAttachments(groupId)
      .then((payload) => {
        if (!cancelled) setListState(payload);
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof GroupAttachmentError
            ? caught
            : new GroupAttachmentError(GROUP_ATTACHMENT_ERROR_CODE.UNKNOWN, { cause: caught }));
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, groupId]);

  const showError = (caught) => {
    setError(caught instanceof GroupAttachmentError
      ? caught
      : new GroupAttachmentError(GROUP_ATTACHMENT_ERROR_CODE.UNKNOWN, { cause: caught }));
  };

  const uploadFile = async (file) => {
    if (!file || isUploading) return;
    lastFileRef.current = file;
    if (file.size > maxFileBytes) {
      setError(new GroupAttachmentError(GROUP_ATTACHMENT_ERROR_CODE.FILE_TOO_LARGE, { maxFileBytes }));
      return;
    }
    setError(null);
    setIsUploading(true);
    try {
      const dto = await uploadGroupAttachment(groupId, file);
      await refreshList();
      onInsert(dto.markdown);
      onClose();
    } catch (caught) {
      showError(caught);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    uploadFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (isUploading) return;
    uploadFile(event.dataTransfer?.files?.[0]);
  };

  const handleInsertExisting = (item) => {
    onInsert(item.markdown);
    onClose();
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteGroupAttachment(groupId, pendingDelete.id);
      setPendingDelete(null);
      await refreshList();
    } catch (caught) {
      showError(caught);
    } finally {
      setIsDeleting(false);
    }
  };

  const limitsText = LIMITS__TEXTLABEL[LANGUAGE]
    .replace('{limit}', formatStorageSize(maxFileBytes, LANGUAGE))
    .replace('{quota}', formatStorageSize(quotaBytes, LANGUAGE));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={TITLE__TEXTLABEL[LANGUAGE]}
      showFooter={false}
      dismissible={!isUploading && !isDeleting}
      size="md"
      className="rewards-modal"
    >
      <StorageUsageBar
        language={LANGUAGE}
        usage={{
          quotaBytes,
          usedBytes,
          usagePercent: usagePercent(usedBytes, quotaBytes),
        }}
      />
      <p className="file-attachment-dialog__limits">{limitsText}</p>
      <div
        className={['file-attachment-dialog__dropzone', isDragging ? 'file-attachment-dialog__dropzone--active' : ''].filter(Boolean).join(' ')}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <p>{DROPHINT__TEXTLABEL[LANGUAGE]}</p>
        <input
          ref={fileInputRef}
          className="file-attachment-dialog__input"
          type="file"
          accept={GROUP_ATTACHMENT_ACCEPT_ATTRIBUTE}
          disabled={isUploading}
          onChange={handleFileChange}
        />
        <Button
          variant="secondary"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {CHOOSEFILE__TEXTLABEL[LANGUAGE]}
        </Button>
        {isUploading ? (
          <LoadingSpinner size="sm" label={UPLOADING__TEXTLABEL[LANGUAGE]} />
        ) : null}
      </div>
      {error ? (
        <div className="file-attachment-dialog__error" role="alert">
          <p>{resolveAttachmentErrorMessage(error, LANGUAGE, { maxFileBytes, quotaBytes })}</p>
          {RETRYABLE_ATTACHMENT_ERROR_CODES.includes(error.code) ? (
            <Button
              variant="secondary"
              disabled={isUploading}
              onClick={() => uploadFile(lastFileRef.current)}
            >
              {RETRY__TEXTLABEL[LANGUAGE]}
            </Button>
          ) : null}
        </div>
      ) : null}
      <section className="file-attachment-dialog__list">
        <h3>{LISTTITLE__TEXTLABEL[LANGUAGE]}</h3>
        {isLoading ? <p>{LOADING__TEXTLABEL[LANGUAGE]}</p> : null}
        {!isLoading && (listState?.items?.length ?? 0) === 0 ? (
          <p>{EMPTYLIST__TEXTLABEL[LANGUAGE]}</p>
        ) : null}
        <ul>
          {(listState?.items ?? []).map((item) => (
            <li key={item.id} className="file-attachment-dialog__item">
              <div>
                <strong>{item.originalFilename}</strong>
                <span>
                  {formatStorageSize(item.sizeBytes, LANGUAGE)}
                  {' · '}
                  {formatCreatedAt(item.createdAt, LANGUAGE)}
                </span>
              </div>
              <div className="file-attachment-dialog__item-actions">
                <Button variant="secondary" size="sm" onClick={() => handleInsertExisting(item)}>
                  {INSERTLINK__TEXTLABEL[LANGUAGE]}
                </Button>
                <Button variant="danger" size="sm" onClick={() => setPendingDelete(item)}>
                  {DELETE__TEXTLABEL[LANGUAGE]}
                </Button>
              </div>
              {pendingDelete?.id === item.id ? (
                <div className="file-attachment-dialog__confirm" role="alertdialog">
                  <p>{DELETECONFIRM__TEXTLABEL[LANGUAGE].replace('{name}', item.originalFilename)}</p>
                  <Button variant="text" onClick={() => setPendingDelete(null)} disabled={isDeleting}>
                    {CANCEL__TEXTLABEL[LANGUAGE]}
                  </Button>
                  <Button variant="danger" onClick={handleConfirmDelete} disabled={isDeleting}>
                    {DELETEFILE__TEXTLABEL[LANGUAGE]}
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </Modal>
  );
}
