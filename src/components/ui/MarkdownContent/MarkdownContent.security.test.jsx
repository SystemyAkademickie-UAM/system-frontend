/**
 * @file MarkdownContent.security.test.jsx
 * @description Hostile markdown must never become live DOM (scripts, handlers, bad URL schemes).
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => 'polish',
}));

import MarkdownContent from './MarkdownContent.jsx';

const VALID_UUID = '3f2b8c1e-9d4a-4e6b-8a1f-0c5d7e9b2a41';
const FORBIDDEN_SELECTOR = 'script, iframe, style, object, embed, form, input, svg:not(.markdown-image__icon):not(.markdown-attachment__icon), link, meta, base';

describe('MarkdownContent — hostile input', () => {
  let container;
  let root;

  const render = (source) => {
    act(() => {
      root.render(createElement(MarkdownContent, { source }));
    });
    return container;
  };

  const attributeNames = () => Array.from(container.querySelectorAll('*'))
    .flatMap((element) => element.getAttributeNames());

  const expectNoLiveMarkup = () => {
    expect(container.querySelectorAll(FORBIDDEN_SELECTOR)).toHaveLength(0);
    expect(attributeNames().filter((name) => name.startsWith('on'))).toEqual([]);
    expect(container.querySelectorAll('[style]:not(.markdown-image)')).toHaveLength(0);
    expect(container.querySelector('[srcdoc]')).toBeNull();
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

  it.each([
    ['script tag', '<script>alert(1)</script>'],
    ['iframe', '<iframe src="https://example.test"></iframe>'],
    ['svg onload', '<svg onload="alert(1)"><circle/></svg>'],
    ['style tag', '<style>body{display:none}</style>'],
    ['html comment', 'a <!-- <script>alert(1)</script> --> b'],
    ['html in table', '| a |\n|---|\n| <script>alert(1)</script><img src=x onerror=alert(1)> |'],
    ['form', '<form action="https://example.test"><input name="x"></form>'],
  ])('does not render %s as live DOM', (_label, source) => {
    render(source);
    expectNoLiveMarkup();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
  });

  it('does not turn a raw <img onerror> into an element', () => {
    render('<img src=x onerror="alert(1)"> and <img src="https://app.example.test/a.png">');
    expect(container.querySelector('img')).toBeNull();
    expectNoLiveMarkup();
  });

  it('neutralises javascript: and data: links', () => {
    render('<a href="javascript:alert(1)">raw</a> [x](javascript:alert(1)) [y](data:text/html,<b>x</b>) [z](vbscript:x)');
    expect(container.querySelector('a')).toBeNull();
    expect(container.innerHTML).not.toMatch(/href=/i);
  });

  it.each([
    ['javascript:', '![x](javascript:alert(1))'],
    ['data: svg', '![x](data:image/svg+xml,%3Csvg%20onload=alert(1)%3E)'],
    ['http:', '![x](http://app.example.test/a.png)'],
    ['protocol-relative', '![x](//app.example.test/a.png)'],
    ['relative', '![x](/relative.png)'],
    ['attachment path with a bad uuid', '![x](/attachments/not-a-uuid)'],
    ['legacy group attachment path', '![x](/api/groups/12/attachments/3f2b8c1e-9d4a-4e6b-8a1f-0c5d7e9b2a41)'],
    ['bad drive uuid', '![x](drive:not-a-uuid)'],
    ['drive without uuid v4', '![x](drive:3f2b8c1e-9d4a-1e6b-8a1f-0c5d7e9b2a41)'],
    ['blob:', '![x](blob:https://app.example.test/1)'],
  ])('does not render an img for a %s source', (_label, source) => {
    render(source);
    expect(container.querySelector('img')).toBeNull();
    expectNoLiveMarkup();
  });

  it('keeps the alt text visible next to the placeholder for a rejected source', () => {
    render('![Schemat](javascript:alert(1))');
    expect(container.textContent).toContain('Obraz niedostępny');
    expect(container.textContent).toContain('Schemat');
  });

  it('renders very long lines without live markup', () => {
    render(`${'<script>'.repeat(2000)}${'a'.repeat(20000)}`);
    expectNoLiveMarkup();
  });

  it('opens http(s) and mailto links safely, and never adds ids or classes from content', () => {
    render('[a](https://app.example.test) [b](http://app.example.test) [c](mailto:x@example.test)\n\n# Title');
    const links = Array.from(container.querySelectorAll('a'));
    expect(links).toHaveLength(3);
    for (const link of links) {
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noopener noreferrer nofollow');
    }
    expect(container.querySelector('[id]')).toBeNull();
    expect(container.querySelector('h1')).toBeNull();
  });

  it('drops relative and fragment links', () => {
    render('[a](/internal) [b](#frag) [c](//app.example.test)');
    expect(container.querySelector('a')).toBeNull();
  });

  it('keeps a valid group attachment link and still blocks arbitrary relative urls', () => {
    render('[ok](/attachments/3f2b8c1e-9d4a-4e6b-8a1f-0c5d7e9b2a41) [bad](/relative.png) [uuid](/attachments/not-a-uuid)');
    const links = Array.from(container.querySelectorAll('a'));
    expect(links).toHaveLength(1);
    expect(links[0].className).toContain('markdown-attachment-link');
    expect(container.querySelector('img')).toBeNull();
    expectNoLiveMarkup();
  });

  it('does not render raw svg from markdown', () => {
    render('<svg onload="alert(1)"><circle /></svg>');
    expect(container.querySelector('svg:not(.markdown-image__icon):not(.markdown-attachment__icon)')).toBeNull();
    expectNoLiveMarkup();
  });

  it('does not render task-list checkboxes', () => {
    render('- [ ] open\n- [x] done');
    expect(container.querySelector('input')).toBeNull();
  });

  describe('images', () => {
    it('renders an external https image with safe attributes', () => {
      render('![a](https://app.example.test/a.png)');
      const images = container.querySelectorAll('img');
      expect(images).toHaveLength(1);
      const image = images[0];
      expect(image.getAttribute('src')).toBe('https://app.example.test/a.png');
      expect(image.getAttribute('loading')).toBe('eager');
      expect(image.getAttribute('referrerpolicy')).toBe('no-referrer');
      expect(image.getAttribute('alt')).toBe('a');
      expect(image.hasAttribute('onerror')).toBe(false);
      expect(image.hasAttribute('crossorigin')).toBe(false);
    });

    it('resolves drive:<uuid> through the API base URL', () => {
      render(`![a](drive:${VALID_UUID})`);
      const image = container.querySelector('img');
      expect(image).not.toBeNull();
      expect(image.getAttribute('src').endsWith(`/drive/${VALID_UUID}`)).toBe(true);
    });

    it('swaps to the placeholder on error and leaves no broken img', () => {
      render('![Diagram sieci](https://app.example.test/a.png)');
      const image = container.querySelector('img');
      act(() => {
        image.dispatchEvent(new Event('error'));
      });

      expect(container.querySelector('img')).toBeNull();
      const placeholder = container.querySelector('.markdown-image--placeholder');
      expect(placeholder).not.toBeNull();
      expect(placeholder.textContent).toContain('Obraz niedostępny');
      expect(placeholder.textContent).toContain('Diagram sieci');
      expect(placeholder.style.minHeight).toBe('96px');
    });

    it('reserves the minimum height while loading', () => {
      render('![a](https://app.example.test/a.png)');
      expect(container.querySelector('.markdown-image').style.minHeight).toBe('96px');
      act(() => {
        container.querySelector('img').dispatchEvent(new Event('load'));
      });
      expect(container.querySelector('.markdown-image').style.minHeight).toBe('');
    });

    it('keeps the title as an attribute value only', () => {
      render('![a](https://app.example.test/a.png "<script>alert(1)</script>")');
      expect(container.querySelector('img').getAttribute('title')).toBe('<script>alert(1)</script>');
      expect(container.querySelector('script')).toBeNull();
    });
  });
});
