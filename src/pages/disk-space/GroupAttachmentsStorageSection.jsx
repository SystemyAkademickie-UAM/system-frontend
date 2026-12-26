/**
 * @file GroupAttachmentsStorageSection.jsx
 * @description Admin table of per-group attachment storage with expand, delete and bulk clean.
 */

import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/ui/Button/Button.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner/LoadingSpinner.jsx';
import { PERCENT_FULL } from '../../constants/driveUpload.constants.js';
import {
  GROUP_ATTACHMENT_BAR_MIN_PERCENT,
  GROUP_ATTACHMENT_USAGE_CRITICAL_PERCENT,
  GROUP_ATTACHMENT_USAGE_WARNING_PERCENT,
} from '../../constants/groupAttachment.constants.js';
import {
  cleanAdminGroupStorage,
  deleteAdminGroupAttachment,
  getAdminGroupStorageDetail,
  listAdminOrganizationGroupStorage,
} from '../../services/groupAttachments.api.js';
import { formatStorageSize } from '../../utils/storage/formatStorageSize.js';
import './GroupAttachmentsStorageSection.css';

const TEXTS = {
  polish: {
    title: 'Załączniki grup (pliki z wpisów)',
    empty: 'Brak załączników w grupach tej organizacji',
    loading: 'Wczytywanie załączników grup…',
    error: 'Nie udało się pobrać załączników grup.',
    retry: 'Spróbuj ponownie',
    colGroup: 'Grupa',
    colLecturer: 'Osoba prowadząca',
    colCount: 'Pliki',
    colUsage: 'Miejsce',
    colActions: 'Akcje',
    showFiles: 'Pokaż pliki',
    hideFiles: 'Ukryj pliki',
    cleanGroup: 'Wyczyść grupę',
    colFilename: 'Nazwa pliku',
    colMime: 'Format',
    colSize: 'Rozmiar',
    colUploader: 'Wgrał',
    colDate: 'Data',
    delete: 'Usuń',
    deleteConfirm: 'Czy na pewno usunąć plik „{name}”? Linki we wpisach grupy przestaną działać.',
    deleteFile: 'Usuń plik',
    cancel: 'Anuluj',
    cleanConfirm: 'Wyczyścić grupę „{name}”? Zostanie usuniętych {count} plików ({size}). Linki we wpisach przestaną działać. Banery grup pozostaną nietknięte.',
    clean: 'Wyczyść',
    deletedFile: 'Usunięto plik. Zwolniono {size}.',
    cleanedGroup: 'Usunięto {count} plików. Zwolniono {size}.',
  },
  english: {
    title: 'Group attachments (post files)',
    empty: 'No group attachments in this organization',
    loading: 'Loading group attachments…',
    error: 'Failed to load group attachments.',
    retry: 'Retry',
    colGroup: 'Group',
    colLecturer: 'Lecturer',
    colCount: 'Files',
    colUsage: 'Storage',
    colActions: 'Actions',
    showFiles: 'Show files',
    hideFiles: 'Hide files',
    cleanGroup: 'Clean group',
    colFilename: 'Filename',
    colMime: 'Type',
    colSize: 'Size',
    colUploader: 'Uploader',
    colDate: 'Date',
    delete: 'Delete',
    deleteConfirm: 'Delete “{name}”? Links in the group posts will stop working.',
    deleteFile: 'Delete file',
    cancel: 'Cancel',
    cleanConfirm: 'Clean group “{name}”? {count} files ({size}) will be deleted. Links in posts will stop working. Group banners stay untouched.',
    clean: 'Clean',
    deletedFile: 'File deleted. Released {size}.',
    cleanedGroup: 'Deleted {count} files. Released {size}.',
  },
};

const DATE_LOCALE = { polish: 'pl-PL', english: 'en-US' };

function usagePercent(usedBytes, quotaBytes) {
  if (!quotaBytes) return 0;
  return (usedBytes / quotaBytes) * PERCENT_FULL;
}

function barClass(percent) {
  if (percent > GROUP_ATTACHMENT_USAGE_CRITICAL_PERCENT) return 'disk-space-bar-critical';
  if (percent > GROUP_ATTACHMENT_USAGE_WARNING_PERCENT) return 'disk-space-bar-warning';
  return 'disk-space-bar-normal';
}

function formatDate(value, language) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(DATE_LOCALE[language] ?? DATE_LOCALE.english);
}

/**
 * @param {Object} props
 * @param {number | null} props.organizationId
 * @param {'polish' | 'english'} props.language
 * @param {number} [props.reloadToken]
 * @param {() => Promise<void> | void} [props.onStorageChanged]
 */
export default function GroupAttachmentsStorageSection({
  organizationId,
  language,
  reloadToken = 0,
  onStorageChanged,
}) {
  const copy = TEXTS[language] ?? TEXTS.english;
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [expandedGroupId, setExpandedGroupId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [pendingClean, setPendingClean] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadGroups = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const payload = await listAdminOrganizationGroupStorage(organizationId);
      setGroups(Array.isArray(payload.groups) ? payload.groups : []);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : copy.error);
    } finally {
      setLoading(false);
    }
  }, [organizationId, copy.error]);

  const loadDetail = useCallback(async (groupId) => {
    if (!organizationId || !groupId) return;
    setDetailLoading(true);
    try {
      const payload = await getAdminGroupStorageDetail(organizationId, groupId);
      setDetail(payload);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : copy.error);
    } finally {
      setDetailLoading(false);
    }
  }, [organizationId, copy.error]);

  useEffect(() => {
    setExpandedGroupId(null);
    setDetail(null);
    setPendingDelete(null);
    setPendingClean(null);
    setFeedback(null);
    loadGroups();
  }, [loadGroups, reloadToken]);

  const refreshAfterChange = async (groupId) => {
    await loadGroups();
    if (groupId && expandedGroupId === groupId) {
      await loadDetail(groupId);
    }
    await onStorageChanged?.();
  };

  const handleToggleFiles = async (group) => {
    if (expandedGroupId === group.groupId) {
      setExpandedGroupId(null);
      setDetail(null);
      return;
    }
    setExpandedGroupId(group.groupId);
    await loadDetail(group.groupId);
  };

  const handleDeleteFile = async () => {
    if (!pendingDelete || !organizationId) return;
    setBusy(true);
    try {
      const result = await deleteAdminGroupAttachment(organizationId, pendingDelete.groupId, pendingDelete.file.id);
      setFeedback(copy.deletedFile.replace('{size}', formatStorageSize(result.releasedBytes, language)));
      setPendingDelete(null);
      await refreshAfterChange(pendingDelete.groupId);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : copy.error);
    } finally {
      setBusy(false);
    }
  };

  const handleCleanGroup = async () => {
    if (!pendingClean || !organizationId) return;
    setBusy(true);
    try {
      const result = await cleanAdminGroupStorage(organizationId, pendingClean.groupId);
      setFeedback(
        copy.cleanedGroup
          .replace('{count}', String(result.deletedCount))
          .replace('{size}', formatStorageSize(result.releasedBytes, language)),
      );
      setPendingClean(null);
      await refreshAfterChange(pendingClean.groupId);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : copy.error);
    } finally {
      setBusy(false);
    }
  };

  const hasAttachments = groups.some((group) => group.attachmentCount > 0);

  return (
    <section className="disk-space-card group-attachments-storage" data-testid="group-attachments-storage">
      <h2 className="disk-space-card-title">{copy.title}</h2>
      {feedback ? <p className="group-attachments-storage__feedback" role="status">{feedback}</p> : null}
      {errorMessage ? (
        <div className="disk-space-error-banner" role="alert">
          <span>{errorMessage}</span>
          <Button variant="secondary" onClick={loadGroups}>{copy.retry}</Button>
        </div>
      ) : null}
      {loading ? (
        <div className="disk-space-loading-wrapper">
          <LoadingSpinner />
          <p className="disk-space-loading-text">{copy.loading}</p>
        </div>
      ) : null}
      {!loading && !hasAttachments ? (
        <div className="disk-space-empty-box">
          <p className="disk-space-empty-text">{copy.empty}</p>
        </div>
      ) : null}
      {!loading && hasAttachments ? (
        <div className="disk-space-table-wrapper">
          <table className="disk-space-table">
            <thead>
              <tr>
                <th>{copy.colGroup}</th>
                <th>{copy.colLecturer}</th>
                <th>{copy.colCount}</th>
                <th>{copy.colUsage}</th>
                <th>{copy.colActions}</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => {
                const percent = usagePercent(group.attachmentBytes, group.groupQuotaBytes);
                const isExpanded = expandedGroupId === group.groupId;
                return (
                  <tr key={group.groupId}>
                    <td>{group.name}</td>
                    <td>{group.lecturerName}</td>
                    <td>{group.attachmentCount}</td>
                    <td>
                      <div className="group-attachments-storage__usage">
                        <span>
                          {formatStorageSize(group.attachmentBytes, language)}
                          {' / '}
                          {formatStorageSize(group.groupQuotaBytes, language)}
                        </span>
                        <div className="disk-space-bar-wrapper">
                          <div
                            className={`disk-space-bar-fill ${barClass(percent)}`}
                            style={{ width: `${Math.min(PERCENT_FULL, Math.max(GROUP_ATTACHMENT_BAR_MIN_PERCENT, percent))}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="group-attachments-storage__actions">
                        <Button variant="secondary" size="sm" onClick={() => handleToggleFiles(group)}>
                          {isExpanded ? copy.hideFiles : copy.showFiles}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={group.attachmentCount === 0 || busy}
                          onClick={() => setPendingClean(group)}
                        >
                          {copy.cleanGroup}
                        </Button>
                      </div>
                      {isExpanded ? (
                        <div className="group-attachments-storage__detail">
                          {detailLoading ? <p>{copy.loading}</p> : null}
                          <table className="disk-space-table">
                            <thead>
                              <tr>
                                <th>{copy.colFilename}</th>
                                <th>{copy.colMime}</th>
                                <th>{copy.colSize}</th>
                                <th>{copy.colUploader}</th>
                                <th>{copy.colDate}</th>
                                <th>{copy.colActions}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(detail?.files ?? []).map((file) => (
                                <tr key={file.id}>
                                  <td>{file.originalFilename}</td>
                                  <td>{file.mimeType}</td>
                                  <td>{formatStorageSize(file.sizeBytes, language)}</td>
                                  <td>{file.uploaderName}</td>
                                  <td>{formatDate(file.createdAt, language)}</td>
                                  <td>
                                    <Button
                                      variant="danger"
                                      size="sm"
                                      disabled={busy}
                                      onClick={() => setPendingDelete({ groupId: group.groupId, file })}
                                    >
                                      {copy.delete}
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      {pendingDelete ? (
        <div className="disk-space-confirm" role="alertdialog">
          <p>{copy.deleteConfirm.replace('{name}', pendingDelete.file.originalFilename)}</p>
          <Button variant="text" onClick={() => setPendingDelete(null)} disabled={busy}>{copy.cancel}</Button>
          <Button variant="danger" onClick={handleDeleteFile} disabled={busy}>{copy.deleteFile}</Button>
        </div>
      ) : null}
      {pendingClean ? (
        <div className="disk-space-confirm" role="alertdialog">
          <p>
            {copy.cleanConfirm
              .replace('{name}', pendingClean.name)
              .replace('{count}', String(pendingClean.attachmentCount))
              .replace('{size}', formatStorageSize(pendingClean.attachmentBytes, language))}
          </p>
          <Button variant="text" onClick={() => setPendingClean(null)} disabled={busy}>{copy.cancel}</Button>
          <Button variant="danger" onClick={handleCleanGroup} disabled={busy}>{copy.clean}</Button>
        </div>
      ) : null}
    </section>
  );
}
