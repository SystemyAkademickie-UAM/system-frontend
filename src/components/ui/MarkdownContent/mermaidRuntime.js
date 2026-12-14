/**
 * @file mermaidRuntime.js
 * @description Lazy mermaid pipeline: dynamic import, one-time configuration, parse, render with a
 * timeout, sanitize. Nothing is imported until a diagram is actually rendered.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { sanitizeMermaidSvg } from './sanitizeMermaidSvg.js';
import {
  MERMAID_ELEMENT_ID_PREFIX,
  MERMAID_FALLBACK_THEME,
  MERMAID_MAX_TEXT_SIZE,
  MERMAID_RENDER_TIMEOUT_MS,
  MERMAID_THEMES_BY_APP_THEME,
} from './mermaidLimits.js';

// === STAŁE I ETYKIETY JĘZYKOWE ===
let librariesPromise = null;
let configuredTheme = null;
let diagramCounter = 0;

function loadLibraries() {
  if (!librariesPromise) {
    librariesPromise = Promise.all([import('mermaid'), import('dompurify')])
      .then(([mermaidModule, purifyModule]) => ({
        mermaid: mermaidModule.default,
        purify: purifyModule.default,
      }))
      .catch((error) => {
        librariesPromise = null;
        throw error;
      });
  }
  return librariesPromise;
}

function resolveTheme() {
  const appTheme = globalThis.document?.documentElement?.getAttribute('data-theme');
  return MERMAID_THEMES_BY_APP_THEME[appTheme] ?? MERMAID_FALLBACK_THEME;
}

/** Initializes mermaid once per theme (`click` handlers are disabled by `securityLevel: 'strict'`). */
function configure(mermaid) {
  const theme = resolveTheme();
  if (configuredTheme === theme) {
    return;
  }

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    logLevel: 'error',
    maxTextSize: MERMAID_MAX_TEXT_SIZE,
    // Mermaid 12 reads the root option; `flowchart.htmlLabels` alone still emits <foreignObject>,
    // which the sanitizer strips together with every node label.
    htmlLabels: false,
    flowchart: { htmlLabels: false },
    theme,
  });
  configuredTheme = theme;
}

function withTimeout(promise, timeoutMs) {
  let timerId;
  const timeout = new Promise((_resolve, reject) => {
    timerId = setTimeout(() => reject(new Error('Mermaid render timed out')), timeoutMs);
  });
  promise.catch(() => {});

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timerId));
}

/** Mermaid leaves temporary nodes in document.body when a render fails; remove them. */
function removeTemporaryNodes(elementId) {
  for (const id of [elementId, `d${elementId}`]) {
    const node = document.getElementById(id);
    if (node && node.parentElement === document.body) {
      node.remove();
    }
  }
}

// === GŁÓWNA LOGIKA NARZĘDZIOWA I EKSPORTY ===
/**
 * Renders mermaid source to a sanitized SVG string.
 *
 * @param {string} source
 * @returns {Promise<string>} sanitized SVG markup
 * @throws {Error} on import failure, invalid source, timeout, or when sanitizing leaves no SVG
 */
export async function renderMermaidSvg(source) {
  const { mermaid, purify } = await loadLibraries();
  configure(mermaid);

  if (!(await mermaid.parse(source, { suppressErrors: true }))) {
    throw new Error('Invalid mermaid source');
  }

  diagramCounter += 1;
  const elementId = `${MERMAID_ELEMENT_ID_PREFIX}${diagramCounter}`;
  let rendered;
  try {
    rendered = await withTimeout(mermaid.render(elementId, source), MERMAID_RENDER_TIMEOUT_MS);
  } finally {
    removeTemporaryNodes(elementId);
  }

  const safeSvg = sanitizeMermaidSvg(purify, rendered.svg);
  if (!/<svg[\s>]/i.test(safeSvg)) {
    throw new Error('Sanitized diagram is empty');
  }

  return safeSvg;
}
