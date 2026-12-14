/**
 * @file MermaidDiagram.jsx
 * @description Renders one ```mermaid fence as an SVG diagram. Any problem (too big, too many,
 * invalid, timeout, sanitizer result empty, failed import) falls back to the source as a code block.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useLayoutEffect, useRef, useState } from 'react';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { MERMAID_MAX_DIAGRAMS_PER_ENTRY, MERMAID_MAX_SOURCE_LENGTH } from './mermaidLimits.js';
import { renderMermaidSvg } from './mermaidRuntime.js';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const RENDERFAILED__TEXTLABEL = {
  polish: 'Nie udało się wyświetlić diagramu',
  english: 'Could not render the diagram',
};

const TOOMANY__TEXTLABEL = {
  polish: `Nie udało się wyświetlić diagramu: wpis może zawierać najwyżej ${MERMAID_MAX_DIAGRAMS_PER_ENTRY} diagramy`,
  english: `Could not render the diagram: an entry can contain at most ${MERMAID_MAX_DIAGRAMS_PER_ENTRY} diagrams`,
};

const LOADING__TEXTLABEL = {
  polish: 'Ładowanie diagramu…',
  english: 'Loading diagram…',
};

function DiagramFallback({ source, notice }) {
  return (
    <div className="mermaid-diagram mermaid-diagram--fallback">
      <p className="mermaid-diagram__notice" role="note">{notice}</p>
      <pre><code>{source}</code></pre>
    </div>
  );
}

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {string} props.source mermaid source
 * @param {number} [props.index=0] position among the diagrams of the entry (0-based)
 */
export default function MermaidDiagram({ source, index = 0 }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const trimmedSource = String(source ?? '').replace(/\s+$/, '');
  const isTooMany = index >= MERMAID_MAX_DIAGRAMS_PER_ENTRY;
  const isBlocked = isTooMany || trimmedSource.length > MERMAID_MAX_SOURCE_LENGTH || trimmedSource.trim().length === 0;
  const [result, setResult] = useState({ source: null, svg: null, failed: false });
  const containerRef = useRef(null);

  useLayoutEffect(() => {
    if (isBlocked) return undefined;

    let isCancelled = false;
    renderMermaidSvg(trimmedSource)
      .then((svg) => {
        if (!isCancelled) setResult({ source: trimmedSource, svg, failed: false });
      })
      .catch(() => {
        if (!isCancelled) setResult({ source: trimmedSource, svg: null, failed: true });
      });

    return () => {
      isCancelled = true;
    };
  }, [isBlocked, trimmedSource]);

  const isCurrent = result.source === trimmedSource;
  const svg = isCurrent ? result.svg : null;

  useLayoutEffect(() => {
    // The sanitized SVG string is injected here and nowhere else in the app: DOMPurify has
    // already stripped scripts, handlers, foreignObject and external references.
    if (svg && containerRef.current) {
      containerRef.current.innerHTML = svg;
    }
  }, [svg]);

  if (isBlocked || (isCurrent && result.failed)) {
    return (
      <DiagramFallback
        source={trimmedSource}
        notice={isTooMany ? TOOMANY__TEXTLABEL[LANGUAGE] : RENDERFAILED__TEXTLABEL[LANGUAGE]}
      />
    );
  }

  if (!svg) {
    return (
      <div className="mermaid-diagram mermaid-diagram--loading" role="status" aria-busy="true">
        {LOADING__TEXTLABEL[LANGUAGE]}
      </div>
    );
  }

  return <div ref={containerRef} className="mermaid-diagram mermaid-diagram--ready" />;
}
