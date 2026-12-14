/**
 * @file rehypeMermaidIndex.js
 * @description Rehype plugin that numbers ```mermaid fences (document order) so the renderer can
 * enforce the per-entry diagram limit. Runs after sanitizing, so the marker comes from us only.
 */

// === IMPORTY I STAŁE MODUŁU ===
import { MERMAID_FENCE_LANGUAGE } from './mermaidLimits.js';

const MERMAID_CLASS = new RegExp(`^language-${MERMAID_FENCE_LANGUAGE}$`, 'i');

/** Property set on `pre` nodes that hold a mermaid fence. */
export const MERMAID_INDEX_PROPERTY = 'dataMermaidIndex';

function isMermaidFence(node) {
  if (node.type !== 'element' || node.tagName !== 'pre') {
    return false;
  }
  const code = node.children?.[0];
  const classNames = code?.type === 'element' && code.tagName === 'code' ? code.properties?.className : null;
  return Array.isArray(classNames) && classNames.some((name) => MERMAID_CLASS.test(String(name)));
}

// === GŁÓWNA LOGIKA NARZĘDZIOWA I EKSPORTY ===
/** @returns {(tree: object) => void} */
export default function rehypeMermaidIndex() {
  return (tree) => {
    let nextIndex = 0;
    const visit = (node) => {
      if (isMermaidFence(node)) {
        node.properties = { ...node.properties, [MERMAID_INDEX_PROPERTY]: nextIndex };
        nextIndex += 1;
        return;
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

/**
 * Plain text of a hast node (used to read the fence source).
 *
 * @param {object} node
 * @returns {string}
 */
export function getHastText(node) {
  if (node.type === 'text') {
    return node.value;
  }
  return (node.children ?? []).map(getHastText).join('');
}
