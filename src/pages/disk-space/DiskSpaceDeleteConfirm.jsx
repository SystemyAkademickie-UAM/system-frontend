/**
 * @file DiskSpaceDeleteConfirm.jsx
 * @description Confirmation panel for deleting stored files; explains the consequences and, when files are
 * still used as group banners, names the groups and offers "Delete anyway".
 */

// === IMPORTY I ZALEŻNOŚCI ===
import ConfirmActions from '../../components/ui/ConfirmActions/ConfirmActions.jsx';
import {
  CANCEL__TEXTLABEL,
  CONFIRMCONSEQUENCES__TEXTLABEL,
  CONFIRMMANY__TEXTLABEL,
  CONFIRMSINGLE__TEXTLABEL,
  DELETE__TEXTLABEL,
  DELETEANYWAY__TEXTLABEL,
  DELETING__TEXTLABEL,
  INUSE__TEXTLABEL,
} from './diskSpaceDeletionMessages.js';

const SINGLE_FILE_COUNT = 1;

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {'polish' | 'english'} props.language
 * @param {{ files: { ref: string }[], blocked: { groups: { id: number, name: string }[] }[] | null }} props.pending
 * @param {boolean} props.isDeleting
 * @param {() => void} props.onConfirm
 * @param {() => void} props.onCancel
 */
export default function DiskSpaceDeleteConfirm({ language, pending, isDeleting, onConfirm, onCancel }) {
  const isForceStep = pending.blocked !== null;
  const groupNames = isForceStep
    ? [...new Set(pending.blocked.flatMap((entry) => entry.groups.map((group) => group.name)))].join(', ')
    : '';
  const question = pending.files.length === SINGLE_FILE_COUNT
    ? CONFIRMSINGLE__TEXTLABEL[language].replace('{name}', pending.files[0].ref)
    : CONFIRMMANY__TEXTLABEL[language].replace('{count}', String(pending.files.length));
  const confirmLabel = isDeleting
    ? DELETING__TEXTLABEL[language]
    : (isForceStep ? DELETEANYWAY__TEXTLABEL[language] : DELETE__TEXTLABEL[language]);

  return (
    <div className="disk-space-confirm" role="alertdialog" aria-label={DELETE__TEXTLABEL[language]} data-testid="disk-space-confirm">
      {isForceStep ? (
        <p className="disk-space-confirm__text">{INUSE__TEXTLABEL[language].replace('{groups}', groupNames)}</p>
      ) : (
        <>
          <p className="disk-space-confirm__text">{question}</p>
          <p className="disk-space-confirm__text">{CONFIRMCONSEQUENCES__TEXTLABEL[language]}</p>
        </>
      )}
      <ConfirmActions
        onReject={onCancel}
        onConfirm={onConfirm}
        rejectLabel={CANCEL__TEXTLABEL[language]}
        confirmLabel={confirmLabel}
      />
    </div>
  );
}
