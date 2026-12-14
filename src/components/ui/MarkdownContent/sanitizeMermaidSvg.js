/**
 * @file sanitizeMermaidSvg.js
 * @description Sanitizes SVG produced by mermaid before it is injected into the page.
 */

// === IMPORTY I STAŁE MODUŁU ===
/** Matches CSS/attribute values that fetch remote resources or run script (local `url(#id)` is fine). */
const UNSAFE_VALUE_PATTERN = /url\s*\(\s*(?!['"]?#)|@import|expression\s*\(|javascript:/i;

const SANITIZE_OPTIONS = {
  USE_PROFILES: { svg: true, svgFilters: true },
  FORBID_TAGS: ['foreignObject', 'script', 'image', 'use'],
  FORBID_ATTR: ['onload', 'onerror', 'onclick'],
};

// === GŁÓWNA LOGIKA NARZĘDZIOWA I EKSPORTY ===
/**
 * @param {{ sanitize: Function, addHook: Function, removeHook: Function }} purify DOMPurify instance
 * @param {string} svg
 * @returns {string} sanitized markup (possibly empty)
 */
export function sanitizeMermaidSvg(purify, svg) {
  const dropUnsafeAttribute = (_node, data) => {
    if (UNSAFE_VALUE_PATTERN.test(data.attrValue)) {
      data.keepAttr = false;
    }
  };
  const emptyUnsafeStyle = (node, data) => {
    if (data.tagName === 'style' && UNSAFE_VALUE_PATTERN.test(node.textContent ?? '')) {
      node.textContent = '';
    }
  };

  purify.addHook('uponSanitizeAttribute', dropUnsafeAttribute);
  purify.addHook('uponSanitizeElement', emptyUnsafeStyle);
  try {
    return String(purify.sanitize(svg, SANITIZE_OPTIONS));
  } finally {
    purify.removeHook('uponSanitizeAttribute', dropUnsafeAttribute);
    purify.removeHook('uponSanitizeElement', emptyUnsafeStyle);
  }
}
