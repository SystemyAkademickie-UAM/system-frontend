/**
 * @file useDiskSpaceFileDeletion.js
 * @description Selection and sequential deletion of stored files for the disk space page:
 * confirm step, "delete anyway" for group banners (force) and one summary toast per run.
 */

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../components/ui/Toast/Toast.jsx';
import { deleteOrganizationStorageFile, StorageFileInUseError } from '../../services/organizationAdmin.api.js';
import { buildDeletionSummary } from './diskSpaceDeletionMessages.js';

/**
 * @param {Object} params
 * @param {number | null} params.organizationId
 * @param {'polish' | 'english'} params.language
 * @param {() => Promise<void>} params.onDeleted refreshes the file list after files were removed
 */
export default function useDiskSpaceFileDeletion({ organizationId, language, onDeleted }) {
  const toast = useToast();
  const [selectedRefs, setSelectedRefs] = useState([]);
  /** @type {[{ files: object[], blocked: { file: object, groups: { id: number, name: string }[] }[] | null } | null, Function]} */
  const [pending, setPending] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setSelectedRefs([]);
    setPending(null);
  }, [organizationId]);

  const toggleRef = useCallback((ref) => {
    setSelectedRefs((previous) => (previous.includes(ref) ? previous.filter((item) => item !== ref) : [...previous, ref]));
  }, []);

  const setAllRefs = useCallback((refs) => setSelectedRefs(refs), []);

  const requestDeletion = useCallback((files) => {
    if (files.length === 0) return;
    setPending({ files, blocked: null });
  }, []);

  const cancel = useCallback(() => setPending(null), []);

  const runDeletion = async (files, force) => {
    const outcome = { total: files.length, deleted: 0, failed: 0, releasedBytes: 0, usage: null };
    const deletedRefs = [];
    const blocked = [];
    setIsDeleting(true);
    for (const file of files) {
      try {
        // Sequential on purpose: one request at a time keeps the usage numbers in the summary consistent.
        const result = await deleteOrganizationStorageFile(organizationId, file.ref, { force });
        outcome.deleted += 1;
        outcome.releasedBytes += result.releasedBytes ?? 0;
        outcome.usage = result.usage ?? outcome.usage;
        deletedRefs.push(file.ref);
      } catch (error) {
        if (error instanceof StorageFileInUseError) {
          blocked.push({ file, groups: error.groups });
          continue;
        }
        outcome.failed += 1;
      }
    }
    setIsDeleting(false);
    setSelectedRefs((previous) => previous.filter((ref) => !deletedRefs.includes(ref)));
    setPending(blocked.length > 0 ? { files: blocked.map((entry) => entry.file), blocked } : null);

    const hasSomethingToReport = outcome.deleted > 0 || outcome.failed > 0;
    if (hasSomethingToReport) {
      const message = buildDeletionSummary(outcome, language);
      if (outcome.failed > 0) toast.showError(message);
      else toast.showSuccess(message);
    }
    if (outcome.deleted > 0) await onDeleted();
  };

  const confirm = () => {
    if (!pending || isDeleting) return Promise.resolve();
    return runDeletion(pending.files, pending.blocked !== null);
  };

  return { selectedRefs, toggleRef, setAllRefs, pending, isDeleting, requestDeletion, cancel, confirm };
}
