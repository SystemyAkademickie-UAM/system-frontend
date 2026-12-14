/**
 * @file StorageUsageBar.jsx
 * @description Organization storage usage: a bar with "Used X of Y (N%)" text and a warning near the quota.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import {
  PERCENT_FULL,
  STORAGE_USAGE_WARNING_PERCENT,
} from '../../../constants/driveUpload.constants.js';
import { formatStorageSize } from '../../../utils/storage/formatStorageSize.js';
import './ImageInsertUploadTab.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const USAGE__TEXTLABEL = {
  polish: 'Wykorzystano {used} z {quota} ({percent}%)',
  english: 'Used {used} of {quota} ({percent}%)',
};

const USAGEWARNING__TEXTLABEL = {
  polish: 'Zostało mało wolnego miejsca w przestrzeni dyskowej organizacji.',
  english: 'Your organization is running low on disk space.',
};

const USAGEBAR__TEXTLABEL = {
  polish: 'Wykorzystanie przestrzeni dyskowej',
  english: 'Disk space usage',
};

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {'polish' | 'english'} props.language
 * @param {{ quotaBytes: number, usedBytes: number, usagePercent: number }} props.usage
 */
export default function StorageUsageBar({ language, usage }) {
  const percent = Math.min(PERCENT_FULL, Math.max(0, usage.usagePercent));
  const isWarning = percent >= STORAGE_USAGE_WARNING_PERCENT;
  const text = USAGE__TEXTLABEL[language]
    .replace('{used}', formatStorageSize(usage.usedBytes, language))
    .replace('{quota}', formatStorageSize(usage.quotaBytes, language))
    .replace('{percent}', String(Math.round(percent)));

  return (
    <div className="storage-usage" data-testid="storage-usage">
      <div
        className="storage-usage__track"
        role="progressbar"
        aria-label={USAGEBAR__TEXTLABEL[language]}
        aria-valuemin={0}
        aria-valuemax={PERCENT_FULL}
        aria-valuenow={Math.round(percent)}
      >
        <div
          className={['storage-usage__fill', isWarning ? 'storage-usage__fill--warning' : ''].filter(Boolean).join(' ')}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="storage-usage__text">{text}</p>
      {isWarning ? (
        <p className="storage-usage__warning" role="status" data-testid="storage-usage-warning">
          {USAGEWARNING__TEXTLABEL[language]}
        </p>
      ) : null}
    </div>
  );
}
