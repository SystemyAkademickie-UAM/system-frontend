/**
 * @file ImageInsertDialog.jsx
 * @description Small dialog for inserting an image into markdown. Built around a tab list
 * (IMAGE_INSERT_TABS): an external https address or a file uploaded to the organization drive.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useEffect, useState } from 'react';
import Modal from '../Modal/Modal.jsx';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { isAllowedExternalImageUrl } from '../MarkdownContent/markdownImage.js';
import ImageInsertUploadTab from './ImageInsertUploadTab.jsx';
import ImageInsertWebTab from './ImageInsertWebTab.jsx';
import '../../../pages/groups/group-rewards/shared/rewardsModals.css';
import './MarkdownEditor.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const TITLE__TEXTLABEL = {
  polish: 'Wstaw obraz',
  english: 'Insert image',
};

const INSERT__TEXTLABEL = {
  polish: 'Wstaw',
  english: 'Insert',
};

const WEBTAB__TEXTLABEL = {
  polish: 'Z internetu',
  english: 'From the web',
};

const UPLOADTAB__TEXTLABEL = {
  polish: 'Prześlij plik',
  english: 'Upload',
};

const TABS__TEXTLABEL = {
  polish: 'Źródło obrazu',
  english: 'Image source',
};

const DRIVE_REF_PREFIX = 'drive:';

/**
 * Tabs of the dialog. Each tab has a `Panel` (props: language, draft, onDraftChange) and
 * `resolveSource(draft)` returning the markdown `src` to insert, or `null` while invalid.
 */
const IMAGE_INSERT_TABS = [
  {
    id: 'web',
    label: WEBTAB__TEXTLABEL,
    Panel: ImageInsertWebTab,
    resolveSource: (draft) => (isAllowedExternalImageUrl(draft.url.trim()) ? draft.url.trim() : null),
  },
  {
    id: 'upload',
    label: UPLOADTAB__TEXTLABEL,
    Panel: ImageInsertUploadTab,
    resolveSource: (draft) => (draft.uploaded && !draft.isUploading ? `${DRIVE_REF_PREFIX}${draft.uploaded.driveRef}` : null),
  },
];

const EMPTY_DRAFT = { url: '', alt: '', file: null, uploaded: null, isUploading: false };

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {() => void} props.onClose
 * @param {(image: { alt: string, src: string }) => void} props.onInsert
 * @param {string} [props.initialAlt] e.g. the text selected in the editor
 * @param {number | string | null} [props.groupId]
 */
export default function ImageInsertDialog({ isOpen, onClose, onInsert, initialAlt = '', groupId = null }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const [activeTabId, setActiveTabId] = useState(IMAGE_INSERT_TABS[0].id);
  const [draft, setDraft] = useState({ ...EMPTY_DRAFT, alt: initialAlt });

  useEffect(() => {
    if (!isOpen) return;
    setActiveTabId(IMAGE_INSERT_TABS[0].id);
    setDraft({ ...EMPTY_DRAFT, alt: initialAlt });
  }, [isOpen, initialAlt]);

  const activeTab = IMAGE_INSERT_TABS.find((tab) => tab.id === activeTabId) ?? IMAGE_INSERT_TABS[0];
  const source = activeTab.resolveSource(draft);

  const handleConfirm = () => {
    if (!source) return;
    onInsert({ alt: draft.alt, src: source });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={TITLE__TEXTLABEL[LANGUAGE]}
      onConfirm={handleConfirm}
      confirmDisabled={!source}
      dismissible={!draft.isUploading}
      confirmLabel={INSERT__TEXTLABEL[LANGUAGE]}
      size="md"
      className="rewards-modal"
    >
      <div className="markdown-image-dialog__tabs" role="tablist" aria-label={TABS__TEXTLABEL[LANGUAGE]}>
        {IMAGE_INSERT_TABS.map((tab) => (
          <button
            key={tab.id}
            id={`markdown-image-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={tab.id === activeTab.id}
            aria-controls={`markdown-image-panel-${tab.id}`}
            className={['markdown-editor__tab', tab.id === activeTab.id ? 'markdown-editor__tab--active' : ''].filter(Boolean).join(' ')}
            onClick={() => setActiveTabId(tab.id)}
          >
            {tab.label[LANGUAGE]}
          </button>
        ))}
      </div>
      <div
        id={`markdown-image-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`markdown-image-tab-${activeTab.id}`}
      >
        <activeTab.Panel
          language={LANGUAGE}
          draft={draft}
          groupId={groupId}
          onDraftChange={(patch) => setDraft((previous) => ({ ...previous, ...patch }))}
        />
      </div>
    </Modal>
  );
}
