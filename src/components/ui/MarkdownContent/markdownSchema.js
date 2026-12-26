/**
 * @file markdownSchema.js
 * @description Strict sanitize schema (allow-list) and URL transform for rendered post markdown.
 * Raw HTML is never rendered; only the elements and attributes listed here survive.
 */

// === IMPORTY I STAŁE MODUŁU ===
import { defaultSchema } from 'rehype-sanitize';
import { isGroupAttachmentPath } from '../../../services/groupAttachments.api.js';

const LINK_PROTOCOLS = ['http', 'https', 'mailto'];
const IMAGE_PROTOCOLS = ['https', 'drive'];
const CODE_LANGUAGE_CLASS = /^language-[\w+#.-]+$/i;

/** Elements allowed in rendered posts (h5/h6, task checkboxes, footnotes, raw HTML are not). */
export const MARKDOWN_ALLOWED_TAGS = [
  'p', 'br', 'em', 'strong', 'del',
  'h1', 'h2', 'h3', 'h4',
  'ul', 'ol', 'li', 'blockquote',
  'code', 'pre', 'hr',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'a', 'img',
];

// === SŁOWNIKI, MAPOWANIA I EKSPORTY ===
/** Schema for `rehype-sanitize`: no `style`, no `class` from content (except code language), no ids. */
export const markdownSchema = {
  ...defaultSchema,
  tagNames: MARKDOWN_ALLOWED_TAGS,
  attributes: {
    a: ['href'],
    img: ['src', 'alt', 'title'],
    code: [['className', CODE_LANGUAGE_CLASS]],
  },
  protocols: {
    href: LINK_PROTOCOLS,
    src: IMAGE_PROTOCOLS,
  },
  required: {},
  clobber: [],
  clobberPrefix: '',
  strip: ['script', 'style'],
  allowComments: false,
  allowDoctypes: false,
};

/**
 * Strict replacement for react-markdown's default `urlTransform` (which silently drops `drive:`).
 * Relative, protocol-relative and any other scheme become an empty string.
 *
 * @param {string} url
 * @param {string} key property name (`href` or `src`)
 * @returns {string}
 */
export function markdownUrlTransform(url, key) {
  const trimmed = String(url ?? '').trim();
  if (isGroupAttachmentPath(trimmed)) {
    return trimmed;
  }
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed)?.[1]?.toLowerCase();
  if (!scheme) {
    return '';
  }

  const allowedSchemes = key === 'src' ? IMAGE_PROTOCOLS : LINK_PROTOCOLS;
  return allowedSchemes.includes(scheme) ? trimmed : '';
}
