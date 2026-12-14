/**
 * @file markdownToPlainText.js
 * @description Strips post markdown down to plain text so sentence counting (card width)
 * works on what the reader sees. Images count as no sentence, code and mermaid fences as one.
 */

// === IMPORTY I STAŁE MODUŁU ===
const CODE_BLOCK_PLACEHOLDER = 'code.';
const FENCE_PATTERN = /^ {0,3}(`{3,}|~{3,})/;
const HORIZONTAL_RULE_PATTERN = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const TABLE_SEPARATOR_PATTERN = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;
const TABLE_ROW_PATTERN = /^\s*\|.*\|\s*$/;

const INLINE_RULES = [
  [/!\[[^\]]*\]\([^)]*\)/g, ''],
  [/\[([^\]]*)\]\([^)]*\)/g, '$1'],
  [/<(?:https?:\/\/|mailto:)[^>\s]*>/gi, ''],
  [/<!--[\s\S]*?-->/g, ''],
  [/<\/?[a-z][^>]*>/gi, ''],
  [/`+([^`\n]*)`+/g, '$1'],
  [/(\*\*|__)(?=\S)([^\n]*?\S)\1/g, '$2'],
  [/~~(?=\S)([^\n]*?\S)~~/g, '$1'],
  [/(^|[^\w*])\*(?=\S)([^*\n]*?\S)\*(?![\w*])/g, '$1$2'],
  [/(^|[^\w_])_(?=\S)([^_\n]*?\S)_(?![\w_])/g, '$1$2'],
  [/\\([\\`*_{}[\]()#+\-.!|>~])/g, '$1'],
];

const BLOCK_PREFIX_RULES = [
  [/^ {0,3}#{1,6}[ \t]+/, ''],
  [/^ {0,3}(?:>[ \t]?)+/, ''],
  [/^\s*[-*+][ \t]+(?:\[[ xX]\][ \t]+)?/, ''],
  [/^\s*\d{1,9}[.)][ \t]+/, ''],
];

// === GŁÓWNA LOGIKA NARZĘDZIOWA I EKSPORTY ===
function stripBlockSyntax(line) {
  if (HORIZONTAL_RULE_PATTERN.test(line) || TABLE_SEPARATOR_PATTERN.test(line) && line.includes('-') && line.includes('|')) {
    return null;
  }

  let result = line;
  if (TABLE_ROW_PATTERN.test(result)) {
    result = result.trim().slice(1, -1).split('|').map((cell) => cell.trim()).join(' ');
  }

  for (const [pattern, replacement] of BLOCK_PREFIX_RULES) {
    result = result.replace(pattern, replacement);
  }

  return result;
}

function stripInlineSyntax(line) {
  return INLINE_RULES.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), line);
}

/**
 * @param {unknown} source markdown source
 * @returns {string} plain text; unchanged for text without markdown
 */
export function markdownToPlainText(source) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const output = [];
  let openFence = null;

  for (const line of lines) {
    const fence = FENCE_PATTERN.exec(line)?.[1];

    if (openFence) {
      const isClosing = fence && fence[0] === openFence[0] && fence.length >= openFence.length
        && line.trim() === fence;
      if (isClosing) {
        openFence = null;
      }
      continue;
    }

    if (fence) {
      openFence = fence;
      output.push(CODE_BLOCK_PLACEHOLDER);
      continue;
    }

    const blockStripped = stripBlockSyntax(line);
    if (blockStripped === null) {
      continue;
    }
    output.push(stripInlineSyntax(blockStripped));
  }

  return output.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
