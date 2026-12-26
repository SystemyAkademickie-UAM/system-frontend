/**
 * @file MarkdownContent.render.test.jsx
 * @description Rendering of regular markdown and legacy plain text by MarkdownContent.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => 'polish',
}));

import MarkdownContent from './MarkdownContent.jsx';

describe('MarkdownContent — rendering', () => {
  let container;
  let root;

  const render = (source, props = {}) => {
    act(() => {
      root.render(createElement(MarkdownContent, { source, ...props }));
    });
  };

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('renders bold, italic and strikethrough', () => {
    render('**gruby** *kursywa* ~~skreślony~~');
    expect(container.querySelector('strong').textContent).toBe('gruby');
    expect(container.querySelector('em').textContent).toBe('kursywa');
    expect(container.querySelector('del').textContent).toBe('skreślony');
  });

  it('renders headings one level lower', () => {
    render('# A\n## B\n### C\n#### D');
    expect(container.querySelector('h1')).toBeNull();
    expect(Array.from(container.querySelectorAll('h2, h3, h4, h5')).map((h) => h.tagName)).toEqual(['H2', 'H3', 'H4', 'H5']);
  });

  it('renders nested lists, quotes, code and rules', () => {
    render('- a\n  - b\n\n1. x\n2. y\n\n> cytat\n\n`inline`\n\n```js\nconst a = 1;\n```\n\n---');
    expect(container.querySelectorAll('ul ul li')).toHaveLength(1);
    expect(container.querySelectorAll('ol > li')).toHaveLength(2);
    expect(container.querySelector('blockquote').textContent.trim()).toBe('cytat');
    expect(container.querySelector('pre code').textContent).toContain('const a = 1;');
    expect(container.querySelector('hr')).not.toBeNull();
  });

  it('renders links as safe new-tab anchors', () => {
    render('[maq](https://app.example.test/x)');
    const link = container.querySelector('a');
    expect(link.getAttribute('href')).toBe('https://app.example.test/x');
    expect(link.getAttribute('target')).toBe('_blank');
  });

  it('renders GFM tables inside a horizontally scrollable wrapper', () => {
    render('| a | b |\n|---|---|\n| 1 | 2 |');
    expect(container.querySelector('.markdown-content__table-wrap > table')).not.toBeNull();
    expect(container.querySelectorAll('th')).toHaveLength(2);
    expect(container.querySelectorAll('td')).toHaveLength(2);
  });

  it('keeps soft line breaks as <br>', () => {
    render('pierwsza\ndruga\ntrzecia');
    expect(container.querySelectorAll('br')).toHaveLength(2);
    expect(container.textContent).toBe('pierwsza\ndruga\ntrzecia');
  });

  it('renders legacy plain text unchanged, line breaks kept', () => {
    render('Witajcie na zajęciach.\nProszę przynieść laptopy!');
    expect(container.querySelectorAll('p')).toHaveLength(1);
    expect(container.querySelectorAll('br')).toHaveLength(1);
    expect(container.querySelector('p').textContent).toBe('Witajcie na zajęciach.\nProszę przynieść laptopy!');
  });

  it('applies the variant and extra class names', () => {
    render('x', { variant: 'preview', className: 'extra' });
    const wrapper = container.firstElementChild;
    expect(wrapper.className).toContain('markdown-content--preview');
    expect(wrapper.className).toContain('extra');
  });

  it('renders a group attachment link as a pill that opens in a new tab', () => {
    const attachmentId = '3f2b8c1e-9d4a-4e6b-8a1f-0c5d7e9b2a41';
    render(`[notes.pdf](/api/groups/12/attachments/${attachmentId})`);
    const link = container.querySelector('a.markdown-attachment-link');
    expect(link).not.toBeNull();
    expect(link.getAttribute('href').endsWith(`/groups/12/attachments/${attachmentId}`)).toBe(true);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.querySelector('svg.markdown-attachment__icon')).not.toBeNull();
    expect(link.textContent).toContain('notes.pdf');
  });

  it('renders a group attachment image through the API base URL', () => {
    const attachmentId = '3f2b8c1e-9d4a-4e6b-8a1f-0c5d7e9b2a41';
    render(`![wykres](/api/groups/12/attachments/${attachmentId})`);
    const image = container.querySelector('img');
    expect(image).not.toBeNull();
    expect(image.getAttribute('src').endsWith(`/groups/12/attachments/${attachmentId}`)).toBe(true);
  });
});
