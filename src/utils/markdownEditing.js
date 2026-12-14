/**
 * @file markdownEditing.js
 * @description Pure text transformations behind the markdown editor toolbar.
 * Every function takes the text with a selection and returns `{ text, selStart, selEnd }`.
 */

// === IMPORTY I STAŁE MODUŁU ===
/** Toolbar actions understood by `applyFormat`. */
export const FORMAT_KIND = {
  bold: 'bold',
  italic: 'italic',
  strike: 'strike',
  h2: 'h2',
  h3: 'h3',
  bulletList: 'bulletList',
  numberedList: 'numberedList',
  quote: 'quote',
  code: 'code',
  codeBlock: 'codeBlock',
  link: 'link',
  rule: 'rule',
  diagram: 'diagram',
};

/** Default placeholders; the editor passes translated ones. */
export const DEFAULT_FORMAT_LABELS = {
  linkText: 'link',
  linkUrl: 'https://',
  diagramStart: 'Start',
  diagramEnd: 'End',
};

const INLINE_MARKERS = {
  [FORMAT_KIND.bold]: '**',
  [FORMAT_KIND.italic]: '*',
  [FORMAT_KIND.strike]: '~~',
  [FORMAT_KIND.code]: '`',
};

const LINE_PREFIX_FAMILIES = {
  [FORMAT_KIND.h2]: { prefix: () => '## ', pattern: /^ {0,3}#{1,6}[ \t]+/, own: /^## / },
  [FORMAT_KIND.h3]: { prefix: () => '### ', pattern: /^ {0,3}#{1,6}[ \t]+/, own: /^### / },
  [FORMAT_KIND.bulletList]: { prefix: () => '- ', pattern: /^\s*(?:[-*+]|\d{1,9}[.)])[ \t]+/, own: /^- / },
  [FORMAT_KIND.numberedList]: { prefix: (index) => `${index + 1}. `, pattern: /^\s*(?:[-*+]|\d{1,9}[.)])[ \t]+/, own: /^\d{1,9}\. / },
  [FORMAT_KIND.quote]: { prefix: () => '> ', pattern: /^ {0,3}>[ \t]?/, own: /^> / },
};

const MERMAID_FENCE_LANGUAGE = 'mermaid';
const URL_PREFIX = /^https?:\/\/\S+$/i;

// === GŁÓWNA LOGIKA NARZĘDZIOWA I EKSPORTY ===
function normalizeSelection(text, selStart, selEnd) {
  const clamp = (value) => Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), text.length);
  const start = clamp(selStart);
  const end = clamp(selEnd);
  return start <= end ? [start, end] : [end, start];
}

function toggleInline(text, start, end, marker, isMarkerUnambiguous) {
  const width = marker.length;
  const before = text.slice(start - width, start);
  const after = text.slice(end, end + width);
  const selected = text.slice(start, end);

  const isSingleStarInsideDouble = !isMarkerUnambiguous
    && (text[start - width - 1] === marker || text[end + width] === marker);
  if (before === marker && after === marker && !isSingleStarInsideDouble) {
    return {
      text: text.slice(0, start - width) + selected + text.slice(end + width),
      selStart: start - width,
      selEnd: end - width,
    };
  }

  const isWrapped = selected.length >= width * 2
    && selected.startsWith(marker)
    && selected.endsWith(marker)
    && (isMarkerUnambiguous || !selected.startsWith(marker + marker));
  if (isWrapped) {
    const inner = selected.slice(width, selected.length - width);
    return { text: text.slice(0, start) + inner + text.slice(end), selStart: start, selEnd: start + inner.length };
  }

  return {
    text: text.slice(0, start) + marker + selected + marker + text.slice(end),
    selStart: start + width,
    selEnd: end + width,
  };
}

function toggleLinePrefix(text, start, end, kind) {
  const family = LINE_PREFIX_FAMILIES[kind];
  const blockStart = text.lastIndexOf('\n', start - 1) + 1;
  const nextBreak = text.indexOf('\n', end);
  const blockEnd = nextBreak === -1 ? text.length : nextBreak;
  const lines = text.slice(blockStart, blockEnd).split('\n');
  const filledLines = lines.filter((line) => line.trim().length > 0);
  const isRemoving = filledLines.length > 0 && filledLines.every((line) => family.own.test(line));

  let counter = 0;
  const nextLines = lines.map((line) => {
    if (line.trim().length === 0 && lines.length > 1) {
      return line;
    }
    const stripped = line.replace(family.pattern, '');
    if (isRemoving) {
      return stripped;
    }
    const prefix = family.prefix(counter);
    counter += 1;
    return prefix + stripped;
  });

  const block = nextLines.join('\n');
  const nextText = text.slice(0, blockStart) + block + text.slice(blockEnd);
  if (start !== end) {
    return { text: nextText, selStart: blockStart, selEnd: blockStart + block.length };
  }

  const caret = Math.max(blockStart, start + block.length - (blockEnd - blockStart));
  return { text: nextText, selStart: caret, selEnd: caret };
}

/**
 * Inserts a block surrounded by blank lines. The selection is `selLength` characters at `selOffset`
 * inside the block, or a caret after the block when `selOffset` is `null`.
 */
function insertBlock(text, position, block, selOffset, selLength) {
  const before = text.slice(0, position);
  const after = text.slice(position);

  let prefix = '\n\n';
  if (before.length === 0 || before.endsWith('\n\n')) {
    prefix = '';
  } else if (before.endsWith('\n')) {
    prefix = '\n';
  }

  let suffix = '\n\n';
  if (after.length === 0) {
    suffix = '\n';
  } else if (after.startsWith('\n\n')) {
    suffix = '';
  } else if (after.startsWith('\n')) {
    suffix = '\n';
  }

  const blockStart = before.length + prefix.length;
  const selStart = selOffset === null ? blockStart + block.length + suffix.length : blockStart + selOffset;
  return {
    text: before + prefix + block + suffix + after,
    selStart,
    selEnd: selStart + selLength,
  };
}

function wrapCodeBlock(text, start, end) {
  const selected = text.slice(start, end);
  const lineStart = start === 0 || text[start - 1] === '\n';
  const lineEnd = end === text.length || text[end] === '\n';
  const open = `${lineStart ? '' : '\n'}\`\`\`\n`;
  const close = `\n\`\`\`${lineEnd ? '' : '\n'}`;
  const selStart = start + open.length;

  return {
    text: text.slice(0, start) + open + selected + close + text.slice(end),
    selStart,
    selEnd: selStart + selected.length,
  };
}

function wrapLink(text, start, end, labels) {
  const selected = text.slice(start, end);
  const isUrl = URL_PREFIX.test(selected);
  const linkText = isUrl || selected.length === 0 ? labels.linkText : selected;
  const linkUrl = isUrl ? selected : labels.linkUrl;
  const markdown = `[${linkText}](${linkUrl})`;
  const selStart = isUrl || selected.length === 0 ? start + 1 : start + markdown.length - linkUrl.length - 1;
  const selLength = isUrl || selected.length === 0 ? linkText.length : linkUrl.length;

  return {
    text: text.slice(0, start) + markdown + text.slice(end),
    selStart,
    selEnd: selStart + selLength,
  };
}

/**
 * Mermaid template inserted by the "diagram" button.
 *
 * @param {{ diagramStart: string, diagramEnd: string }} labels
 * @returns {string}
 */
export function buildDiagramTemplate(labels = DEFAULT_FORMAT_LABELS) {
  return `\`\`\`${MERMAID_FENCE_LANGUAGE}\nflowchart TD\n  A[${labels.diagramStart}] --> B[${labels.diagramEnd}]\n\`\`\``;
}

/**
 * Applies a toolbar action to the text.
 *
 * @param {string} text
 * @param {number} selStart
 * @param {number} selEnd
 * @param {keyof typeof FORMAT_KIND} kind
 * @param {Partial<typeof DEFAULT_FORMAT_LABELS>} [labels]
 * @returns {{ text: string, selStart: number, selEnd: number }}
 */
export function applyFormat(text, selStart, selEnd, kind, labels = {}) {
  const source = String(text ?? '');
  const [start, end] = normalizeSelection(source, selStart, selEnd);
  const resolvedLabels = { ...DEFAULT_FORMAT_LABELS, ...labels };

  if (kind === FORMAT_KIND.code && source.slice(start, end).includes('\n')) {
    return wrapCodeBlock(source, start, end);
  }
  if (INLINE_MARKERS[kind]) {
    return toggleInline(source, start, end, INLINE_MARKERS[kind], kind !== FORMAT_KIND.italic);
  }
  if (LINE_PREFIX_FAMILIES[kind]) {
    return toggleLinePrefix(source, start, end, kind);
  }

  switch (kind) {
    case FORMAT_KIND.codeBlock:
      return wrapCodeBlock(source, start, end);
    case FORMAT_KIND.link:
      return wrapLink(source, start, end, resolvedLabels);
    case FORMAT_KIND.rule:
      return insertBlock(source, end, '---', null, 0);
    case FORMAT_KIND.diagram: {
      const template = buildDiagramTemplate(resolvedLabels);
      const bodyOffset = template.indexOf('flowchart');
      return insertBlock(source, end, template, bodyOffset, template.length - bodyOffset - '\n```'.length);
    }
    default:
      return { text: source, selStart: start, selEnd: end };
  }
}

function escapeImageAlt(alt) {
  return String(alt ?? '').replace(/[\r\n]+/g, ' ').replace(/[[\]]/g, '').trim();
}

function escapeImageUrl(url) {
  return String(url ?? '').trim().replace(
    /[\s()<>]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`,
  );
}

/**
 * Inserts `![alt](src)` at the caret. A non-empty selection is replaced and, unless `alt` is given, becomes the alt text.
 *
 * @param {string} text
 * @param {number} selStart
 * @param {number} selEnd
 * @param {{ alt?: string, src: string }} image
 * @returns {{ text: string, selStart: number, selEnd: number }}
 */
export function insertImage(text, selStart, selEnd, { alt = '', src }) {
  const source = String(text ?? '');
  const [start, end] = normalizeSelection(source, selStart, selEnd);
  const altText = escapeImageAlt(alt) || escapeImageAlt(source.slice(start, end));
  const markdown = `![${altText}](${escapeImageUrl(src)})`;
  const caret = start + markdown.length;

  return {
    text: source.slice(0, start) + markdown + source.slice(end),
    selStart: caret,
    selEnd: caret,
  };
}
