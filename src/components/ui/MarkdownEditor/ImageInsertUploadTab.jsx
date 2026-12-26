/**
 * @file ImageInsertUploadTab.jsx
 * @description "Upload" tab of the image dialog: file picker, drag-and-drop and clipboard paste,
 * client-side checks, storage usage, upload to the organization drive and the optimization summary.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useEffect, useRef, useState } from 'react';
import Button from '../Button/Button.jsx';
import {
  DRIVE_UPLOAD_ERROR_CODE,
  ENTRY_IMAGE_ACCEPT_ATTRIBUTE,
  ENTRY_IMAGE_ACCEPTED_MIME_TYPES,
  ENTRY_IMAGE_FALLBACK_MAX_FILE_BYTES,
  PERCENT_FULL,
  STORAGE_NO_SPACE_AVAILABLE_BYTES,
} from '../../../constants/driveUpload.constants.js';
import {
  GROUP_ATTACHMENT_FALLBACK_GROUP_QUOTA_BYTES,
  GROUP_ATTACHMENT_FALLBACK_MAX_FILE_BYTES,
} from '../../../constants/groupAttachment.constants.js';
import { getStorageUsage, uploadEntryImage } from '../../../services/driveUpload.api.js';
import { formatStorageSize } from '../../../utils/storage/formatStorageSize.js';
import ImageInsertAltField from './ImageInsertAltField.jsx';
import StorageUsageBar from './StorageUsageBar.jsx';
import { RETRYABLE_UPLOAD_ERROR_CODES, resolveUploadErrorMessage } from './imageUploadMessages.js';
import './ImageInsertUploadTab.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const DROPHINT__TEXTLABEL = {
  polish: 'Przeciągnij obraz tutaj lub wklej go ze schowka.',
  english: 'Drag an image here or paste it from the clipboard.',
};

const CHOOSEFILE__TEXTLABEL = {
  polish: 'Wybierz plik',
  english: 'Choose a file',
};

const CHANGEFILE__TEXTLABEL = {
  polish: 'Zmień plik',
  english: 'Change file',
};

const FORMATS__TEXTLABEL = {
  polish: 'Dozwolone formaty: PNG, JPEG, GIF, WebP. Maksymalny rozmiar pliku: {limit}.',
  english: 'Allowed formats: PNG, JPEG, GIF, WebP. Maximum file size: {limit}.',
};

const GROUPLIMITS__TEXTLABEL = {
  polish: 'Maksymalny rozmiar pliku: {limit}. Limit grupy: {quota}.',
  english: 'Maximum file size: {limit}. Group quota: {quota}.',
};

const UPLOAD__TEXTLABEL = {
  polish: 'Prześlij',
  english: 'Upload',
};

const UPLOADING__TEXTLABEL = {
  polish: 'Przesyłanie…',
  english: 'Uploading…',
};

const RETRY__TEXTLABEL = {
  polish: 'Spróbuj ponownie',
  english: 'Try again',
};

const OPTIMIZED__TEXTLABEL = {
  polish: 'Zoptymalizowano: {from} → {to}. Kliknij „Wstaw”, aby dodać obraz do wpisu.',
  english: 'Optimized: {from} → {to}. Click “Insert” to add the image to the entry.',
};

const PREVIEW__TEXTLABEL = {
  polish: 'Podgląd',
  english: 'Preview',
};

const PREVIEWEMPTY__TEXTLABEL = {
  polish: 'Podgląd pojawi się po wybraniu pliku.',
  english: 'A preview appears once you choose a file.',
};

const PREVIEWALT__TEXTLABEL = {
  polish: 'Podgląd wybranego pliku',
  english: 'Preview of the selected file',
};

const MIME_TYPE_IMAGE_PREFIX = 'image/';

// === POMOCNICZE ===
/** @returns {string | null} an upload error code, or `null` when the file may be uploaded. */
function findClientSideRejection(file, usage, maxFileSizeBytes) {
  if (!ENTRY_IMAGE_ACCEPTED_MIME_TYPES.includes(file.type)) {
    return DRIVE_UPLOAD_ERROR_CODE.UNSUPPORTED_TYPE;
  }
  if (file.size > maxFileSizeBytes) {
    return DRIVE_UPLOAD_ERROR_CODE.TOO_LARGE;
  }
  if (usage && usage.availableBytes <= STORAGE_NO_SPACE_AVAILABLE_BYTES) {
    return DRIVE_UPLOAD_ERROR_CODE.QUOTA_EXCEEDED;
  }
  return null;
}

function findImageFile(fileList) {
  return Array.from(fileList ?? []).find((file) => file.type.startsWith(MIME_TYPE_IMAGE_PREFIX)) ?? fileList?.[0] ?? null;
}

function usagePercent(usedBytes, quotaBytes) {
  if (!quotaBytes) return 0;
  return (usedBytes / quotaBytes) * PERCENT_FULL;
}

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {'polish' | 'english'} props.language
 * @param {{ file: File | null, alt: string, uploaded: { driveRef: string, size: number, originalSize: number } | null, isUploading: boolean }} props.draft
 * @param {(patch: Object) => void} props.onDraftChange
 * @param {number | string | null} [props.groupId]
 */
export default function ImageInsertUploadTab({ language, draft, onDraftChange, groupId = null }) {
  const { file, alt, uploaded, isUploading } = draft;
  const [usage, setUsage] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);
  const hasGroupId = groupId !== null && groupId !== undefined && groupId !== '';
  const maxFileSizeBytes = usage?.entryImageMaxFileBytes
    ?? (hasGroupId ? GROUP_ATTACHMENT_FALLBACK_MAX_FILE_BYTES : ENTRY_IMAGE_FALLBACK_MAX_FILE_BYTES);
  const groupQuotaBytes = usage?.quotaBytes ?? GROUP_ATTACHMENT_FALLBACK_GROUP_QUOTA_BYTES;

  useEffect(() => {
    let cancelled = false;
    getStorageUsage(hasGroupId ? groupId : undefined)
      .then((nextUsage) => {
        if (!cancelled) setUsage(nextUsage);
      })
      .catch((error) => {
        if (!cancelled && error.code === DRIVE_UPLOAD_ERROR_CODE.FORBIDDEN) setUploadError(error);
      });
    return () => {
      cancelled = true;
    };
  }, [groupId, hasGroupId]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const pickFile = (candidate) => {
    if (!candidate || isUploading) return;
    const rejection = findClientSideRejection(candidate, usage, maxFileSizeBytes);
    if (rejection) {
      setUploadError({ code: rejection, details: usage ?? {} });
      onDraftChange({ file: null, uploaded: null });
      return;
    }
    setUploadError(null);
    onDraftChange({ file: candidate, uploaded: null });
  };

  const upload = async () => {
    if (!file || isUploading) return;
    setUploadError(null);
    onDraftChange({ isUploading: true });
    try {
      const result = await uploadEntryImage(file, hasGroupId ? groupId : undefined);
      onDraftChange({ uploaded: result, isUploading: false });
      getStorageUsage(hasGroupId ? groupId : undefined).then(setUsage).catch(() => {});
    } catch (error) {
      setUploadError({ code: error.code ?? DRIVE_UPLOAD_ERROR_CODE.UNKNOWN, details: error.details ?? {} });
      onDraftChange({ isUploading: false });
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    pickFile(findImageFile(event.dataTransfer?.files));
  };

  const handlePaste = (event) => {
    const pasted = findImageFile(event.clipboardData?.files);
    if (!pasted) return;
    event.preventDefault();
    pickFile(pasted);
  };

  const errorMessage = uploadError ? resolveUploadErrorMessage(uploadError, language, { maxFileSizeBytes }) : null;
  const isRetryable = uploadError ? RETRYABLE_UPLOAD_ERROR_CODES.includes(uploadError.code) : false;

  return (
    <div className="rewards-modal__form" onPaste={handlePaste}>
      {usage ? (
        <StorageUsageBar
          language={language}
          usage={hasGroupId
            ? { ...usage, usagePercent: usagePercent(usage.usedBytes, usage.quotaBytes) }
            : usage}
        />
      ) : null}
      <div
        className={['markdown-image-upload__dropzone', isDragging ? 'markdown-image-upload__dropzone--active' : ''].filter(Boolean).join(' ')}
        data-testid="image-upload-dropzone"
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <p className="rewards-modal__field-hint">{DROPHINT__TEXTLABEL[language]}</p>
        <input
          ref={fileInputRef}
          type="file"
          className="markdown-image-upload__input"
          accept={ENTRY_IMAGE_ACCEPT_ATTRIBUTE}
          data-testid="image-upload-input"
          onChange={(event) => {
            pickFile(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        <Button type="button" variant="secondary" size="md" disabled={isUploading} onClick={() => fileInputRef.current?.click()}>
          {file ? CHANGEFILE__TEXTLABEL[language] : CHOOSEFILE__TEXTLABEL[language]}
        </Button>
        <p className="rewards-modal__field-hint">
          {hasGroupId
            ? GROUPLIMITS__TEXTLABEL[language]
              .replace('{limit}', formatStorageSize(maxFileSizeBytes, language))
              .replace('{quota}', formatStorageSize(groupQuotaBytes, language))
            : FORMATS__TEXTLABEL[language].replace('{limit}', formatStorageSize(maxFileSizeBytes, language))}
        </p>
      </div>

      {errorMessage ? (
        <p className="markdown-image-upload__error" role="alert" data-testid="image-upload-error">
          <span>{errorMessage}</span>
          {isRetryable && file ? (
            <Button type="button" variant="secondary" size="md" onClick={upload}>{RETRY__TEXTLABEL[language]}</Button>
          ) : null}
        </p>
      ) : null}

      <ImageInsertAltField language={language} value={alt} onChange={(nextAlt) => onDraftChange({ alt: nextAlt })} />

      <div className="rewards-modal__field">
        <span className="rewards-modal__label">{PREVIEW__TEXTLABEL[language]}</span>
        <div className="markdown-image-dialog__preview" data-testid="image-insert-preview">
          {file && previewUrl ? (
            <>
              <p className="markdown-image-upload__file-name">{file.name} ({formatStorageSize(file.size, language)})</p>
              <img className="markdown-image-upload__preview-img" src={previewUrl} alt={PREVIEWALT__TEXTLABEL[language]} />
            </>
          ) : (
            <p className="rewards-modal__field-hint">{PREVIEWEMPTY__TEXTLABEL[language]}</p>
          )}
        </div>
      </div>

      {file && !uploaded ? (
        <Button type="button" variant="primary" size="md" disabled={isUploading} onClick={upload}>
          {isUploading ? UPLOADING__TEXTLABEL[language] : UPLOAD__TEXTLABEL[language]}
        </Button>
      ) : null}

      {uploaded ? (
        <p className="markdown-image-upload__result" role="status" data-testid="image-upload-result">
          {OPTIMIZED__TEXTLABEL[language]
            .replace('{from}', formatStorageSize(uploaded.originalSize, language))
            .replace('{to}', formatStorageSize(uploaded.size, language))}
        </p>
      ) : null}
    </div>
  );
}
