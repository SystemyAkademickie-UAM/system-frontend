/**
 * @file diskSpaceDeletionMessages.js
 * @description Bilingual labels of the file deletion UI on the disk space page and the summary toast text.
 */

import { formatMegabytesNumber, formatStorageSize } from '../../utils/storage/formatStorageSize.js';

export const DELETE__TEXTLABEL = { polish: 'Usuń', english: 'Delete' };
export const CANCEL__TEXTLABEL = { polish: 'Anuluj', english: 'Cancel' };
export const DELETING__TEXTLABEL = { polish: 'Usuwanie…', english: 'Deleting…' };
export const DELETEANYWAY__TEXTLABEL = { polish: 'Usuń mimo to', english: 'Delete anyway' };
export const DELETESELECTED__TEXTLABEL = { polish: 'Usuń zaznaczone ({count})', english: 'Delete selected ({count})' };
export const SELECTALL__TEXTLABEL = { polish: 'Zaznacz wszystkie pliki', english: 'Select all files' };
export const SELECTFILE__TEXTLABEL = { polish: 'Zaznacz plik', english: 'Select file' };
export const COLUSAGE__TEXTLABEL = { polish: 'Użycie', english: 'Usage' };
export const USEDINENTRIES__TEXTLABEL = { polish: 'Użyty w {count} wpisach', english: 'Used in {count} entries' };
export const USEDASBANNER__TEXTLABEL = { polish: 'Baner grupy', english: 'Group banner' };
export const NOUSAGE__TEXTLABEL = { polish: '—', english: '—' };

export const CONFIRMSINGLE__TEXTLABEL = {
  polish: 'Czy na pewno usunąć plik {name}? Tej operacji nie można cofnąć.',
  english: 'Are you sure you want to delete the file {name}? This cannot be undone.',
};

export const CONFIRMMANY__TEXTLABEL = {
  polish: 'Czy na pewno usunąć zaznaczone pliki ({count})? Tej operacji nie można cofnąć.',
  english: 'Are you sure you want to delete the selected files ({count})? This cannot be undone.',
};

export const CONFIRMCONSEQUENCES__TEXTLABEL = {
  polish: 'Obrazy we wpisach zostaną zastąpione informacją o braku pliku.',
  english: "Images in entries will be replaced by an 'image unavailable' notice.",
};

export const INUSE__TEXTLABEL = {
  polish: 'Te pliki są używane jako banery grup: {groups}. Usunięcie ich spowoduje, że grupy stracą baner.',
  english: 'These files are used as group banners: {groups}. Deleting them will leave those groups without a banner.',
};

const RELEASED__TEXTLABEL = {
  polish: 'Zwolniono {released}; zajęte {used} z {quota} MB',
  english: 'Released {released}; used {used} of {quota} MB',
};

const DELETEDOF__TEXTLABEL = {
  polish: 'Usunięto {deleted} z {total} plików. ',
  english: 'Deleted {deleted} of {total} files. ',
};

const FAILED__TEXTLABEL = {
  polish: ' — nieudane usunięcia ({failed})',
  english: ' — failed deletions ({failed})',
};

const DELETEFAILED__TEXTLABEL = {
  polish: 'Nie udało się usunąć pliku.',
  english: 'Failed to delete the file.',
};

/**
 * Text of the single toast shown after a deletion run.
 * @param {{ total: number, deleted: number, failed: number, releasedBytes: number, usage: { usedBytes: number, quotaBytes: number } | null }} outcome
 * @param {'polish' | 'english'} language
 * @returns {string}
 */
export function buildDeletionSummary(outcome, language) {
  if (outcome.deleted === 0) {
    return DELETEFAILED__TEXTLABEL[language];
  }
  const prefix = outcome.total > 1
    ? DELETEDOF__TEXTLABEL[language].replace('{deleted}', String(outcome.deleted)).replace('{total}', String(outcome.total))
    : '';
  const released = RELEASED__TEXTLABEL[language]
    .replace('{released}', formatStorageSize(outcome.releasedBytes, language))
    .replace('{used}', formatMegabytesNumber(outcome.usage?.usedBytes ?? 0, language))
    .replace('{quota}', formatMegabytesNumber(outcome.usage?.quotaBytes ?? 0, language));
  const failed = outcome.failed > 0 ? FAILED__TEXTLABEL[language].replace('{failed}', String(outcome.failed)) : '';
  return `${prefix}${released}${failed}`;
}
