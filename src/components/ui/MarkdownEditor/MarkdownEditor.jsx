/**
 * @file MarkdownEditor.jsx
 * @description Markdown textarea with a formatting toolbar, Write/Preview tabs, character counter,
 * syntax help and an image-from-the-web dialog.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useId, useLayoutEffect, useRef, useState } from 'react';
import CharacterCounter from '../CharacterCounter/CharacterCounter.jsx';
import InfoTooltip from '../InfoTooltip/InfoTooltip.jsx';
import MarkdownContent from '../MarkdownContent/MarkdownContent.jsx';
import ImageInsertDialog from './ImageInsertDialog.jsx';
import FileAttachmentDialog from './FileAttachmentDialog.jsx';
import { POST_CONTENT_MAX_LENGTH } from '../../../constants/fieldLimits.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { applyFormat, continueListOnEnter, FORMAT_KIND, insertImage, insertSnippet } from '../../../utils/markdownEditing.js';
import '../../../pages/groups/group-rewards/shared/rewardsModals.css';
import './MarkdownEditor.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const WRITETAB__TEXTLABEL = { polish: 'Edycja', english: 'Write' };
const PREVIEWTAB__TEXTLABEL = { polish: 'Podgląd', english: 'Preview' };
const MODES__TEXTLABEL = { polish: 'Tryb edytora', english: 'Editor mode' };
const TOOLBAR__TEXTLABEL = { polish: 'Formatowanie tekstu', english: 'Text formatting' };
const PREVIEWEMPTY__TEXTLABEL = { polish: 'Nic do wyświetlenia.', english: 'Nothing to preview.' };
const HELP__TEXTLABEL = { polish: 'Składnia Markdown', english: 'Markdown syntax' };
const OVERLIMIT__TEXTLABEL = { polish: 'Przekroczono limit znaków.', english: 'Character limit exceeded.' };
const LINKTEXT__TEXTLABEL = { polish: 'tekst', english: 'text' };
const DIAGRAMSTART__TEXTLABEL = { polish: 'Początek', english: 'Start' };
const DIAGRAMEND__TEXTLABEL = { polish: 'Koniec', english: 'End' };

const HELPEXAMPLES__TEXTLABEL = {
  polish: [
    '**pogrubienie**, *kursywa*, ~~skreślenie~~',
    '## Nagłówek',
    '- lista punktowana / 1. numerowana',
    '[tekst](https://adres)',
    '![opis](https://adres/obraz.png)',
    'Załącz plik — PDF, DOCX i inne pliki grupy',
    '```mermaid … ``` — diagram',
  ].join('\n'),
  english: [
    '**bold**, *italic*, ~~strikethrough~~',
    '## Heading',
    '- bulleted list / 1. numbered',
    '[text](https://address)',
    '![description](https://address/image.png)',
    'Attach file — PDF, DOCX and other group files',
    '```mermaid … ``` — diagram',
  ].join('\n'),
};

const IMAGE_ACTION = 'image';
const ATTACH_ACTION = 'attach';
const TOOLBAR_ICON_SIZE = 14;

function ToolbarSvg({ children }) {
  return (
    <svg
      className="markdown-editor__tool-icon"
      width={TOOLBAR_ICON_SIZE}
      height={TOOLBAR_ICON_SIZE}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

const TOOLBAR_ICONS = {
  [FORMAT_KIND.link]: (
    <ToolbarSvg>
      <path d="M10 13a5 5 0 0 0 7.54.54l1.42-1.42a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54L5.04 11.88a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </ToolbarSvg>
  ),
  [IMAGE_ACTION]: (
    <ToolbarSvg>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.25" fill="currentColor" stroke="none" />
      <path d="M3 16l5-5 4 4 3-3 6 6" />
    </ToolbarSvg>
  ),
  [ATTACH_ACTION]: (
    <ToolbarSvg>
      <path d="M21.44 11.05l-8.49 8.49a5.5 5.5 0 0 1-7.78-7.78l8.49-8.49a3.5 3.5 0 0 1 4.95 4.95l-8.5 8.49a1.5 1.5 0 0 1-2.12-2.12l7.78-7.78" />
    </ToolbarSvg>
  ),
  [FORMAT_KIND.diagram]: (
    <ToolbarSvg>
      <rect x="3" y="3" width="8" height="6" rx="1" />
      <rect x="13" y="15" width="8" height="6" rx="1" />
      <path d="M7 9v4h6" />
    </ToolbarSvg>
  ),
};

/** Toolbar definition: glyph is decorative, the accessible name comes from `label`. */
const TOOLBAR_BUTTONS = [
  { action: FORMAT_KIND.bold, glyph: 'B', label: { polish: 'Pogrubienie (Ctrl+B)', english: 'Bold (Ctrl+B)' }, glyphClassName: 'markdown-editor__glyph--bold' },
  { action: FORMAT_KIND.italic, glyph: 'I', label: { polish: 'Kursywa (Ctrl+I)', english: 'Italic (Ctrl+I)' }, glyphClassName: 'markdown-editor__glyph--italic' },
  { action: FORMAT_KIND.strike, glyph: 'S', label: { polish: 'Przekreślenie', english: 'Strikethrough' }, glyphClassName: 'markdown-editor__glyph--strike' },
  { action: FORMAT_KIND.h2, glyph: 'H2', label: { polish: 'Nagłówek 2', english: 'Heading 2' } },
  { action: FORMAT_KIND.h3, glyph: 'H3', label: { polish: 'Nagłówek 3', english: 'Heading 3' } },
  { action: FORMAT_KIND.bulletList, glyph: '•', label: { polish: 'Lista punktowana', english: 'Bulleted list' } },
  { action: FORMAT_KIND.numberedList, glyph: '1.', label: { polish: 'Lista numerowana', english: 'Numbered list' } },
  { action: FORMAT_KIND.quote, glyph: '"', label: { polish: 'Cytat', english: 'Quote' } },
  { action: FORMAT_KIND.code, glyph: '</>', label: { polish: 'Kod', english: 'Code' } },
  { action: FORMAT_KIND.codeBlock, glyph: '{ }', label: { polish: 'Blok kodu', english: 'Code block' } },
  { action: FORMAT_KIND.link, label: { polish: 'Link (Ctrl+K)', english: 'Link (Ctrl+K)' } },
  { action: IMAGE_ACTION, label: { polish: 'Obraz', english: 'Image' } },
  { action: ATTACH_ACTION, label: { polish: 'Załącz plik', english: 'Attach file' } },
  { action: FORMAT_KIND.rule, glyph: '—', label: { polish: 'Linia pozioma', english: 'Horizontal rule' } },
  { action: FORMAT_KIND.diagram, label: { polish: 'Wstaw diagram', english: 'Insert diagram' } },
];

const SHORTCUT_ACTIONS = {
  b: FORMAT_KIND.bold,
  i: FORMAT_KIND.italic,
  k: FORMAT_KIND.link,
};

const TAB = { write: 'write', preview: 'preview' };
const IME_KEY_CODE = 229;

/**
 * Mutates the textarea through the native editing APIs so the browser keeps undo history.
 * Falls back to writing `.value` only when insertText / setRangeText are unavailable (tests).
 */
function applyNativeReplacement(textarea, editStart, editEnd, replacement) {
  textarea.focus();
  textarea.setSelectionRange(editStart, editEnd);

  if (replacement.length > 0) {
    if (typeof document.execCommand === 'function' && document.execCommand('insertText', false, replacement)) {
      return;
    }
  } else if (editEnd > editStart) {
    if (typeof document.execCommand === 'function' && document.execCommand('delete')) {
      return;
    }
  }

  if (typeof textarea.setRangeText === 'function') {
    textarea.setRangeText(replacement, editStart, editEnd, 'end');
    return;
  }

  const nextValue = textarea.value.slice(0, editStart) + replacement + textarea.value.slice(editEnd);
  textarea.value = nextValue;
  const caret = editStart + replacement.length;
  textarea.setSelectionRange(caret, caret);
}

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {string} [props.id]
 * @param {string} [props.label]
 * @param {string} [props.placeholder]
 * @param {number} [props.maxLength=POST_CONTENT_MAX_LENGTH] only shown/flagged, never truncates
 * @param {number} [props.rows=8]
 * @param {string} [props.className]
 * @param {string} [props.textareaClassName]
 * @param {number | string | null} [props.groupId]
 */
export default function MarkdownEditor({
  value,
  onChange,
  id,
  label,
  placeholder,
  maxLength = POST_CONTENT_MAX_LENGTH,
  rows = 8,
  className = '',
  textareaClassName = 'rewards-modal__textarea',
  groupId = null,
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const generatedId = useId();
  const fieldId = id ?? `markdown-editor-${generatedId}`;
  const textareaRef = useRef(null);
  const pendingSelectionRef = useRef(null);
  const [activeTab, setActiveTab] = useState(TAB.write);
  const [imageDialog, setImageDialog] = useState(null);
  const [attachmentDialog, setAttachmentDialog] = useState(null);
  const canAttachFiles = Boolean(groupId);
  const toolbarButtons = canAttachFiles
    ? TOOLBAR_BUTTONS
    : TOOLBAR_BUTTONS.filter((button) => button.action !== ATTACH_ACTION);

  const text = value ?? '';
  const isOverLimit = text.length > maxLength;
  const isWriting = activeTab === TAB.write;
  const formatLabels = {
    linkText: LINKTEXT__TEXTLABEL[LANGUAGE],
    diagramStart: DIAGRAMSTART__TEXTLABEL[LANGUAGE],
    diagramEnd: DIAGRAMEND__TEXTLABEL[LANGUAGE],
  };

  useLayoutEffect(() => {
    const pending = pendingSelectionRef.current;
    const textarea = textareaRef.current;
    if (!pending || !textarea || textarea.value !== text) return;

    pendingSelectionRef.current = null;
    textarea.focus();
    textarea.setSelectionRange(pending.selStart, pending.selEnd);
  });

  const commit = (result) => {
    pendingSelectionRef.current = result;
    onChange(result.text);
  };

  const readSelection = () => {
    const textarea = textareaRef.current;
    return { start: textarea?.selectionStart ?? text.length, end: textarea?.selectionEnd ?? text.length };
  };

  const runAction = (action) => {
    const { start, end } = readSelection();
    if (action === IMAGE_ACTION) {
      setImageDialog({ start, end, selectedText: text.slice(start, end) });
      return;
    }
    if (action === ATTACH_ACTION) {
      setAttachmentDialog({ start, end });
      return;
    }
    commit(applyFormat(text, start, end, action, formatLabels));
  };

  const handleKeyDown = (event) => {
    if (event.isComposing || event.keyCode === IME_KEY_CODE) return;

    if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const result = continueListOnEnter(textarea.value, textarea.selectionStart, textarea.selectionEnd);
      if (!result) return;

      event.preventDefault();
      applyNativeReplacement(textarea, result.editStart, result.editEnd, result.replacement);
      pendingSelectionRef.current = { selStart: result.selStart, selEnd: result.selEnd };
      onChange(result.text);
      return;
    }

    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;

    const action = SHORTCUT_ACTIONS[event.key.toLowerCase()];
    if (!action) return;

    event.preventDefault();
    runAction(action);
  };

  const handleImageInsert = (image) => {
    const { start, end } = imageDialog;
    setImageDialog(null);
    commit(insertImage(text, start, end, image));
  };

  const handleAttachmentInsert = (snippet) => {
    const { start, end } = attachmentDialog;
    setAttachmentDialog(null);
    commit(insertSnippet(text, start, end, snippet));
  };

  const handleTextChange = (event) => {
    pendingSelectionRef.current = null;
    onChange(event.target.value);
  };

  return (
    <div className={['markdown-editor', className].filter(Boolean).join(' ')}>
      <div className="markdown-editor__header">
        {label ? <label className="rewards-modal__label" htmlFor={fieldId}>{label}</label> : <span />}
        <InfoTooltip text={HELPEXAMPLES__TEXTLABEL[LANGUAGE]} ariaLabel={HELP__TEXTLABEL[LANGUAGE]} />
      </div>
      <div className="markdown-editor__tabs" role="tablist" aria-label={MODES__TEXTLABEL[LANGUAGE]}>
        {[
          [TAB.write, WRITETAB__TEXTLABEL],
          [TAB.preview, PREVIEWTAB__TEXTLABEL],
        ].map(([tabId, tabLabel]) => (
          <button
            key={tabId}
            type="button"
            role="tab"
            aria-selected={activeTab === tabId}
            className={['markdown-editor__tab', activeTab === tabId ? 'markdown-editor__tab--active' : ''].filter(Boolean).join(' ')}
            onClick={() => setActiveTab(tabId)}
          >
            {tabLabel[LANGUAGE]}
          </button>
        ))}
      </div>
      <div className="markdown-editor__toolbar" role="toolbar" aria-label={TOOLBAR__TEXTLABEL[LANGUAGE]}>
        {toolbarButtons.map((button) => (
          <button
            key={button.action}
            type="button"
            className="markdown-editor__tool"
            data-action={button.action}
            aria-label={button.label[LANGUAGE]}
            title={button.label[LANGUAGE]}
            disabled={!isWriting}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runAction(button.action)}
          >
            {TOOLBAR_ICONS[button.action] ?? (
              <span aria-hidden="true" className={button.glyphClassName}>{button.glyph}</span>
            )}
          </button>
        ))}
      </div>
      {isWriting ? (
        <textarea
          ref={textareaRef}
          id={fieldId}
          className={[textareaClassName, 'markdown-editor__textarea', isOverLimit ? 'markdown-editor__textarea--error' : ''].filter(Boolean).join(' ')}
          value={text}
          rows={rows}
          placeholder={placeholder}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          aria-invalid={isOverLimit ? true : undefined}
          aria-describedby={isOverLimit ? `${fieldId}-error` : undefined}
        />
      ) : text.trim().length > 0 ? (
        <MarkdownContent source={text} variant="preview" />
      ) : (
        <p className="markdown-editor__preview-empty">{PREVIEWEMPTY__TEXTLABEL[LANGUAGE]}</p>
      )}
      <div className="markdown-editor__footer">
        {isOverLimit ? (
          <span id={`${fieldId}-error`} className="rewards-modal__field-error" role="alert">
            {OVERLIMIT__TEXTLABEL[LANGUAGE]}
          </span>
        ) : <span />}
        <CharacterCounter value={text} maxLength={maxLength} />
      </div>
      <ImageInsertDialog
        isOpen={imageDialog !== null}
        initialAlt={imageDialog?.selectedText ?? ''}
        groupId={groupId}
        onClose={() => setImageDialog(null)}
        onInsert={handleImageInsert}
      />
      {canAttachFiles ? (
        <FileAttachmentDialog
          isOpen={attachmentDialog !== null}
          groupId={groupId}
          onClose={() => setAttachmentDialog(null)}
          onInsert={handleAttachmentInsert}
        />
      ) : null}
    </div>
  );
}
