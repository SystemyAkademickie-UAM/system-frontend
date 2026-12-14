/**
 * @file ImageInsertAltField.jsx
 * @description Alt text field shared by the tabs of the image dialog.
 */

// === STAŁE I ETYKIETY JĘZYKOWE ===
const ALT__TEXTLABEL = {
  polish: 'Opis obrazu (tekst alternatywny)',
  english: 'Image description (alt text)',
};

const ALTHINT__TEXTLABEL = {
  polish: 'Krótki opis dla osób korzystających z czytników ekranu; wyświetla się też, gdy obraz jest niedostępny.',
  english: 'A short description for screen reader users; also shown when the image is unavailable.',
};

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {'polish' | 'english'} props.language
 * @param {string} props.value
 * @param {(alt: string) => void} props.onChange
 */
export default function ImageInsertAltField({ language, value, onChange }) {
  return (
    <div className="rewards-modal__field">
      <label className="rewards-modal__label" htmlFor="markdown-image-alt">{ALT__TEXTLABEL[language]}</label>
      <input
        id="markdown-image-alt"
        type="text"
        className="rewards-modal__input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby="markdown-image-alt-hint"
      />
      <p id="markdown-image-alt-hint" className="rewards-modal__field-hint">{ALTHINT__TEXTLABEL[language]}</p>
    </div>
  );
}
