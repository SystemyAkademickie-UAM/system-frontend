/**
 * @file SmartPostCard.jsx
 * @description Komponent karty SmartPostCard prezentujący dane w spójnym formacie wizualnym.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useMemo, useRef } from 'react';
import { useSmartPostCardWidth } from '../../../hooks/useSmartPostCardWidth.js';
import TexturedSurface from '../TexturedSurface/TexturedSurface.jsx';
import TitleWithDivider from '../TitleWithDivider/TitleWithDivider.jsx';
import MarkdownContent from '../MarkdownContent/MarkdownContent.jsx';
import { markdownToPlainText } from '../../../utils/markdownToPlainText.js';
import './SmartPostCard.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
/**
 * Kafelek wpisu z szerokością zależną od liczby zdań i kreską pod tytułem.
 */

// === GŁÓWNY KOMPONENT WIDOKU ===
export default function SmartPostCard({
  title,
  text,
  surfaceClassName = '',
  innerClassName = '',
  bodyClassName = '',
  titleClassName = '',
  dividerClassName = '',
  textClassName = '',
  titleTag = 'h3',
  trailing = null,
  onDoubleClick = null,
  emptyTitle = 'Bez tytułu',
  emptyText = 'Brak treści.',
}) {

const innerRef = useRef(null);

  const displayTitle = title?.trim() || emptyTitle;
  const hasText = Boolean(text?.trim());
  const displayText = hasText ? text.trim() : emptyText;
  const widthText = useMemo(() => markdownToPlainText(displayText), [displayText]);

  const cardWidth = useSmartPostCardWidth({
    anchorRef: innerRef,
    text: widthText,
  });

// === RENDEROWANIE WIDOKU ===
  return (
    <TexturedSurface
      className={['smart-post-card', surfaceClassName].filter(Boolean).join(' ')}
      style={cardWidth ? { width: `${cardWidth}px`, maxWidth: '100%' } : { maxWidth: '100%' }}
    >
      <article
        ref={innerRef}
        className={['smart-post-card__inner', innerClassName].filter(Boolean).join(' ')}
        onDoubleClick={onDoubleClick}
      >
        <div className="smart-post-card__header" data-smart-post-header>
          <div className="smart-post-card__heading">
            <TitleWithDivider
              title={displayTitle}
              className={titleClassName}
              dividerClassName={dividerClassName}
              as={titleTag}
              titleDataAttr="data-smart-post-title"
            />
          </div>
          {trailing ? (
            <div className="smart-post-card__trailing" data-smart-post-trailing>
              {trailing}
            </div>
          ) : null}
        </div>
        <div className={['smart-post-card__body', bodyClassName].filter(Boolean).join(' ')}>
          <div className={textClassName}>
            {hasText ? <MarkdownContent source={displayText} variant="card" /> : <p>{emptyText}</p>}
          </div>
        </div>
      </article>
    </TexturedSurface>
  );
}
