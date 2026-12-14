/**
 * @file mermaidLimits.js
 * @description Limits and mermaid configuration constants for diagrams embedded in entries.
 */

// === STAŁE BAZOWE I PARAMETRY SYSTEMOWE ===
/** Maximum length of one diagram source (characters). */
export const MERMAID_MAX_SOURCE_LENGTH = 2000;

/** Diagrams rendered per entry; further mermaid fences stay code blocks. */
export const MERMAID_MAX_DIAGRAMS_PER_ENTRY = 3;

/** Time (ms) a single diagram may take to render before falling back to the source. */
export const MERMAID_RENDER_TIMEOUT_MS = 5000;

/** Mermaid's own text-size guard (characters), set to the entry limit for one diagram plus slack. */
export const MERMAID_MAX_TEXT_SIZE = 5000;

/** Language of a fenced block that is rendered as a diagram (compared case-insensitively). */
export const MERMAID_FENCE_LANGUAGE = 'mermaid';

/** Theme used when the app does not expose a light/dark theme. */
export const MERMAID_FALLBACK_THEME = 'neutral';

/** `data-theme` values set on <html> by themeService, mapped to mermaid themes. */
export const MERMAID_THEMES_BY_APP_THEME = {
  dark: 'dark',
  light: 'default',
};

/** Id prefix of temporary render containers (mermaid appends `d` + id to document.body). */
export const MERMAID_ELEMENT_ID_PREFIX = 'maq-mermaid-';
