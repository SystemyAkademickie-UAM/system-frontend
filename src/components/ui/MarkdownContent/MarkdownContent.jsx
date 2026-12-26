/**
 * @file MarkdownContent.jsx
 * @description Renders post markdown as React elements (no HTML strings): CommonMark + GFM,
 * soft line breaks kept, strict sanitizing, raw HTML never rendered.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import rehypeSanitize from 'rehype-sanitize';
import MarkdownImage from './MarkdownImage.jsx';
import MermaidDiagram from './MermaidDiagram.jsx';
import rehypeMermaidIndex, { getHastText, MERMAID_INDEX_PROPERTY } from './rehypeMermaidIndex.js';
import { markdownSchema, markdownUrlTransform } from './markdownSchema.js';
import { buildGroupAttachmentUrl, isGroupAttachmentPath } from '../../../services/groupAttachments.api.js';
import './MarkdownContent.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const REMARK_PLUGINS = [remarkGfm, remarkBreaks];
const REHYPE_PLUGINS = [[rehypeSanitize, markdownSchema], rehypeMermaidIndex];
const LINK_REL = 'noopener noreferrer nofollow';

/** Headings render one level lower, so a post never adds a page-level `h1`. */
function shiftedHeading(Tag) {
  return function ShiftedHeading({ children }) {
    return <Tag>{children}</Tag>;
  };
}

function AttachmentIcon() {
  return (
    <svg
      className="markdown-attachment__icon"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21.44 11.05l-8.49 8.49a5.5 5.5 0 0 1-7.78-7.78l8.49-8.49a3.5 3.5 0 0 1 4.95 4.95l-8.5 8.49a1.5 1.5 0 0 1-2.12-2.12l7.78-7.78"
      />
    </svg>
  );
}

function MarkdownLink({ href, children }) {
  if (!href) {
    return <span>{children}</span>;
  }

  if (isGroupAttachmentPath(href)) {
    const resolvedHref = buildGroupAttachmentUrl(href);
    if (!resolvedHref) {
      return <span>{children}</span>;
    }
    return (
      <a className="markdown-attachment-link" href={resolvedHref} target="_blank" rel="noopener noreferrer">
        <AttachmentIcon />
        <span className="markdown-attachment-link__name">{children}</span>
      </a>
    );
  }

  return (
    <a href={href} target="_blank" rel={LINK_REL}>
      {children}
    </a>
  );
}

function MarkdownTable({ children }) {
  return (
    <div className="markdown-content__table-wrap">
      <table>{children}</table>
    </div>
  );
}

/** ```mermaid fences become diagrams (lazy-loaded); every other `pre` stays a code block. */
function MarkdownPre({ node, children }) {
  const diagramIndex = node?.properties?.[MERMAID_INDEX_PROPERTY];
  if (typeof diagramIndex !== 'number') {
    return <pre>{children}</pre>;
  }

  return <MermaidDiagram source={getHastText(node)} index={diagramIndex} />;
}

const MARKDOWN_COMPONENTS = {
  h1: shiftedHeading('h2'),
  h2: shiftedHeading('h3'),
  h3: shiftedHeading('h4'),
  h4: shiftedHeading('h5'),
  a: MarkdownLink,
  img: MarkdownImage,
  table: MarkdownTable,
  pre: MarkdownPre,
};

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {string} props.source markdown source
 * @param {string} [props.className]
 * @param {'card' | 'preview'} [props.variant='card']
 */
export default function MarkdownContent({ source, className = '', variant = 'card' }) {
  return (
    <div className={['markdown-content', `markdown-content--${variant}`, className].filter(Boolean).join(' ')}>
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={REHYPE_PLUGINS}
        components={MARKDOWN_COMPONENTS}
        urlTransform={markdownUrlTransform}
      >
        {String(source ?? '')}
      </ReactMarkdown>
    </div>
  );
}
