/**
 * @file TexturedSurface.jsx
 * @description Komponent interfejsu użytkownika TexturedSurface.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import './TexturedSurface.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
/**
 * Tło z „postrzępioną” krawędzią — odpowiednik efektu Figma Texture (radius + size).
 *
 * Zewnętrzna ramka (`frameColor`) otacza panel wewnętrzny (`surfaceColor`).
 * Krawędź panelu jest zniekształcana filtrem SVG (szum + displacement), dzięki czemu
 * ramka prześwituje nieregularnie — jak w Figmie przy radius ≈ 20 i size ≈ 35.
 *
 * @param {Object} props
 * @param {import('react').ReactNode} [props.children]
 * @param {string} [props.className]
 * @param {number} [props.radius=20] — border-radius panelu (px)
 * @param {number} [props.textureSize=35] — siła efektu (feDisplacementMap scale)
 * @param {number} [props.frameInset=7] — minimalna szerokość ramki (px)
 * @param {string} [props.frameColor] — kolor ramki (domyślnie token)
 * @param {string} [props.surfaceColor] — kolor panelu (domyślnie token)
 * @param {boolean} [props.fill=false] — rozciągnij na pełną wysokość rodzica / min-height
 */

// === GŁÓWNY KOMPONENT WIDOKU ===
export default function TexturedSurface({
  children,
  className = '',
  radius = 18,
  frameInset = 0,
  frameColor,
  surfaceColor,
  fill = false,
  style: externalStyle,
}) {
  const style = {
    '--texture-radius': `${radius}px`,
    '--texture-frame-inset': `${frameInset}px`,
    ...(frameColor ? { '--texture-frame-color': frameColor } : null),
    ...(surfaceColor ? { '--texture-surface-color': surfaceColor } : null),
    ...externalStyle,
  };

  // === RENDEROWANIE WIDOKU (Gładka karta Apple HIG zamiast poszarpanego filtra SVG) ===
  return (
    <div
      className={['maq-textured-surface', fill ? 'maq-textured-surface--fill' : '', className]
        .filter(Boolean)
        .join(' ')}
      style={style}
    >
      <div className="maq-textured-surface__panel">
        <div className="maq-textured-surface__panel-bg" aria-hidden="true" />
        <div className="maq-textured-surface__panel-content">
          {children}
        </div>
      </div>
    </div>
  );
}
