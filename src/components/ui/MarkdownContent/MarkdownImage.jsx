/**
 * @file MarkdownImage.jsx
 * @description Safe image for post markdown: loads only validated https / drive sources and
 * swaps to a fixed-height placeholder when the image is invalid or fails to load.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useState } from 'react';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { IMAGE_PLACEHOLDER_MIN_HEIGHT_PX, resolveImageSrc } from './markdownImage.js';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const IMAGEUNAVAILABLE__TEXTLABEL = {
  polish: 'Obraz niedostępny',
  english: 'Image unavailable',
};

const PLACEHOLDER_STYLE = { minHeight: `${IMAGE_PLACEHOLDER_MIN_HEIGHT_PX}px` };

function ImagePlaceholder({ alt, label }) {
  return (
    <span className="markdown-image markdown-image--placeholder" style={PLACEHOLDER_STYLE} role="img" aria-label={alt ? `${label}: ${alt}` : label}>
      <svg className="markdown-image__icon" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M9 9.5h.01"
        />
      </svg>
      <span className="markdown-image__label">{label}</span>
      {alt ? <span className="markdown-image__alt">{alt}</span> : null}
    </span>
  );
}

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * Renders one markdown image. Never renders an `img` for a source that failed validation.
 *
 * @param {Object} props
 * @param {string} [props.src] raw markdown source (`https://…` or `drive:<uuid>`)
 * @param {string} [props.alt]
 * @param {string} [props.title] kept as plain text
 */
export default function MarkdownImage({ src, alt = '', title }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const resolved = resolveImageSrc(src);

  return (
    <MarkdownImageLoader
      key={resolved?.url ?? 'invalid'}
      resolved={resolved}
      alt={alt}
      title={title}
      label={IMAGEUNAVAILABLE__TEXTLABEL[LANGUAGE]}
    />
  );
}

function MarkdownImageLoader({ resolved, alt, title, label }) {
  const [status, setStatus] = useState('loading');

  if (!resolved || status === 'failed') {
    return <ImagePlaceholder alt={alt} label={label} />;
  }

  const isLoading = status === 'loading';

  return (
    <span
      className={['markdown-image', isLoading ? 'markdown-image--loading' : ''].filter(Boolean).join(' ')}
      style={isLoading ? PLACEHOLDER_STYLE : undefined}
    >
      <img
        className="markdown-image__img"
        src={resolved.url}
        alt={alt}
        title={title || undefined}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        style={isLoading ? PLACEHOLDER_STYLE : undefined}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('failed')}
      />
    </span>
  );
}
