/**
 * @file ImageInsertWebTab.jsx
 * @description "From the web" tab of the image dialog: https URL, alt text and a live preview
 * that uses the same placeholder logic as rendered entries.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import MarkdownImage from '../MarkdownContent/MarkdownImage.jsx';
import { isAllowedExternalImageUrl } from '../MarkdownContent/markdownImage.js';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const URL__TEXTLABEL = {
  polish: 'Adres obrazu (https)',
  english: 'Image address (https)',
};

const URLERROR__TEXTLABEL = {
  polish: 'Adres musi zaczynać się od https://',
  english: 'The address must start with https://',
};

const ALT__TEXTLABEL = {
  polish: 'Opis obrazu (tekst alternatywny)',
  english: 'Image description (alt text)',
};

const ALTHINT__TEXTLABEL = {
  polish: 'Krótki opis dla osób korzystających z czytników ekranu; wyświetla się też, gdy obraz jest niedostępny.',
  english: 'A short description for screen reader users; also shown when the image is unavailable.',
};

const PREVIEW__TEXTLABEL = {
  polish: 'Podgląd',
  english: 'Preview',
};

const PREVIEWEMPTY__TEXTLABEL = {
  polish: 'Podgląd pojawi się po wpisaniu poprawnego adresu.',
  english: 'A preview appears once you enter a valid address.',
};

const URLPLACEHOLDER = 'https://';

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {'polish' | 'english'} props.language
 * @param {{ url: string, alt: string }} props.draft
 * @param {(patch: Partial<{ url: string, alt: string }>) => void} props.onDraftChange
 */
export default function ImageInsertWebTab({ language, draft, onDraftChange }) {
  const { url, alt } = draft;
  const trimmedUrl = url.trim();
  const isValid = isAllowedExternalImageUrl(trimmedUrl);
  const showError = trimmedUrl.length > 0 && !isValid;

  return (
    <div className="rewards-modal__form">
      <div className="rewards-modal__field">
        <label className="rewards-modal__label" htmlFor="markdown-image-url">{URL__TEXTLABEL[language]}</label>
        <input
          id="markdown-image-url"
          type="url"
          className={['rewards-modal__input', showError ? 'rewards-modal__input--error' : ''].filter(Boolean).join(' ')}
          value={url}
          placeholder={URLPLACEHOLDER}
          onChange={(event) => onDraftChange({ url: event.target.value })}
          aria-invalid={showError ? true : undefined}
          aria-describedby={showError ? 'markdown-image-url-error' : undefined}
          autoComplete="off"
          autoFocus
        />
        {showError ? (
          <p id="markdown-image-url-error" className="rewards-modal__field-error" role="alert">
            {URLERROR__TEXTLABEL[language]}
          </p>
        ) : null}
      </div>
      <div className="rewards-modal__field">
        <label className="rewards-modal__label" htmlFor="markdown-image-alt">{ALT__TEXTLABEL[language]}</label>
        <input
          id="markdown-image-alt"
          type="text"
          className="rewards-modal__input"
          value={alt}
          onChange={(event) => onDraftChange({ alt: event.target.value })}
          aria-describedby="markdown-image-alt-hint"
        />
        <p id="markdown-image-alt-hint" className="rewards-modal__field-hint">{ALTHINT__TEXTLABEL[language]}</p>
      </div>
      <div className="rewards-modal__field">
        <span className="rewards-modal__label">{PREVIEW__TEXTLABEL[language]}</span>
        <div className="markdown-image-dialog__preview" data-testid="image-insert-preview">
          {isValid
            ? <MarkdownImage key={trimmedUrl} src={trimmedUrl} alt={alt} />
            : <p className="rewards-modal__field-hint">{PREVIEWEMPTY__TEXTLABEL[language]}</p>}
        </div>
      </div>
    </div>
  );
}
