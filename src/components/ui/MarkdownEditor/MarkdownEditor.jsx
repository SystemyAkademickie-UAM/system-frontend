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
import { POST_CONTENT_MAX_LENGTH } from '../../../constants/fieldLimits.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { applyFormat, FORMAT_KIND, insertImage } from '../../../utils/markdownEditing.js';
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
    '```mermaid … ``` — diagram',
  ].join('\n'),
  english: [
    '**bold**, *italic*, ~~strikethrough~~',
    '## Heading',
    '- bulleted list / 1. numbered',
    '[text](https://address)',
    '![description](https://address/image.png)',
    '```mermaid … ``` — diagram',
  ].join('\n'),
};

const IMAGE_ACTION = 'image';

/** Toolbar definition: glyph is decorative, the accessible name comes from `label`. */
const TOOLBAR_BUTTONS = [
  { action: FORMAT_KIND.bold, glyph: 'B', label: { polish: 'Pogrubienie (Ctrl+B)', english: 'Bold (Ctrl+B)' }, glyphClassName: 'markdown-editor__glyph--bold' },
  { action: FORMAT_KIND.italic, glyph: 'I', label: { polish: 'Kursywa (Ctrl+I)', english: 'Italic (Ctrl+I)' }, glyphClassName: 'markdown-editor__glyph--italic' },
  { action: FORMAT_KIND.strike, glyph: 'S', label: { polish: 'Przekreślenie', english: 'Strikethrough' }, glyphClassName: 'markdown-editor__glyph--strike' },
  { action: FORMAT_KIND.h2, glyph: 'H2', label: { polish: 'Nagłówek 2', english: 'Heading 2' } },
  { action: FORMAT_KIND.h3, glyph: 'H3', label: { polish: 'Nagłówek 3', english: 'Heading 3' } },
  { action: FORMAT_KIND.bulletList, glyph: '•', label: { polish: 'Lista punktowana', english: 'Bulleted list' } },
  { action: FORMAT_KIND.numberedList, glyph: '1.', label: { polish: 'Lista numerowana', english: 'Numbered list' } },
  { action: FORMAT_KIND.quote, glyph: '❝', label: { polish: 'Cytat', english: 'Quote' } },
  { action: FORMAT_KIND.code, glyph: '</>', label: { polish: 'Kod', english: 'Code' } },
  { action: FORMAT_KIND.codeBlock, glyph: '{ }', label: { polish: 'Blok kodu', english: 'Code block' } },
  { action: FORMAT_KIND.link, glyph: '🔗', label: { polish: 'Link (Ctrl+K)', english: 'Link (Ctrl+K)' } },
  { action: IMAGE_ACTION, glyph: '🖼', label: { polish: 'Obraz', english: 'Image' } },
  { action: FORMAT_KIND.rule, glyph: '―', label: { polish: 'Linia pozioma', english: 'Horizontal rule' } },
  { action: FORMAT_KIND.diagram, glyph: '⬡', label: { polish: 'Wstaw diagram', english: 'Insert diagram' } },
];

const SHORTCUT_ACTIONS = {
  b: FORMAT_KIND.bold,
  i: FORMAT_KIND.italic,
  k: FORMAT_KIND.link,
};

const TAB = { write: 'write', preview: 'preview' };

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
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const generatedId = useId();
  const fieldId = id ?? `markdown-editor-${generatedId}`;
  const textareaRef = useRef(null);
  const pendingSelectionRef = useRef(null);
  const [activeTab, setActiveTab] = useState(TAB.write);
  const [imageDialog, setImageDialog] = useState(null);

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
    commit(applyFormat(text, start, end, action, formatLabels));
  };

  const handleKeyDown = (event) => {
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
        {TOOLBAR_BUTTONS.map((button) => (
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
            <span aria-hidden="true" className={button.glyphClassName}>{button.glyph}</span>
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
        onClose={() => setImageDialog(null)}
        onInsert={handleImageInsert}
      />
    </div>
  );
}
