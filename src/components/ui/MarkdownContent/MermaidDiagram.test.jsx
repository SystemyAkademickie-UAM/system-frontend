/**
 * @file MermaidDiagram.test.jsx
 * @description MermaidDiagram / MarkdownContent diagram pipeline with mermaid and dompurify mocked.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  importCount: { mermaid: 0, dompurify: 0 },
  mermaid: { initialize: vi.fn(), parse: vi.fn(), render: vi.fn() },
  purify: { sanitize: vi.fn(), addHook: vi.fn(), removeHook: vi.fn() },
}));

vi.mock('mermaid', () => {
  mocks.importCount.mermaid += 1;
  return { default: mocks.mermaid };
});

vi.mock('dompurify', () => {
  mocks.importCount.dompurify += 1;
  return { default: mocks.purify };
});

vi.mock('../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => 'polish',
}));

import MarkdownContent from './MarkdownContent.jsx';
import MermaidDiagram from './MermaidDiagram.jsx';

const RAW_SVG = '<svg id="raw"><g></g></svg>';
const CLEAN_SVG = '<svg data-clean="1"><g></g></svg>';
const NOTICE = 'Nie udało się wyświetlić diagramu';

const fence = (body = 'flowchart TD\n  A --> B') => `\`\`\`mermaid\n${body}\n\`\`\``;

describe('MermaidDiagram', () => {
  let container;
  let root;

  const flush = () => act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });

  const renderNode = async (node) => {
    await act(async () => {
      root.render(node);
    });
    await flush();
  };

  const renderMarkdown = (source) => renderNode(createElement(MarkdownContent, { source }));

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    mocks.mermaid.parse.mockReset().mockResolvedValue({ diagramType: 'flowchart' });
    mocks.mermaid.render.mockReset().mockResolvedValue({ svg: RAW_SVG });
    mocks.purify.sanitize.mockReset().mockReturnValue(CLEAN_SVG);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    vi.useRealTimers();
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('never imports mermaid or dompurify for an entry without a mermaid fence', async () => {
    await renderMarkdown('# Tytuł\n\n```js\nconst a = 1;\n```\n\nzwykły tekst');
    expect(mocks.importCount).toEqual({ mermaid: 0, dompurify: 0 });
    expect(mocks.mermaid.render).not.toHaveBeenCalled();
    expect(container.querySelector('pre code').textContent).toContain('const a = 1;');
  });

  it('renders a diagram and injects the sanitized SVG, not the raw one', async () => {
    await renderMarkdown(`przed\n\n${fence()}\n\npo`);

    expect(mocks.importCount).toEqual({ mermaid: 1, dompurify: 1 });
    expect(mocks.mermaid.parse).toHaveBeenCalledWith('flowchart TD\n  A --> B', { suppressErrors: true });
    expect(mocks.mermaid.render).toHaveBeenCalledTimes(1);
    expect(mocks.purify.sanitize.mock.calls[0][0]).toBe(RAW_SVG);

    const options = mocks.purify.sanitize.mock.calls[0][1];
    expect(options.USE_PROFILES).toEqual({ svg: true, svgFilters: true });
    expect(options.FORBID_TAGS).toEqual(expect.arrayContaining(['foreignObject', 'script']));

    const diagram = container.querySelector('.mermaid-diagram--ready');
    expect(diagram.innerHTML).toBe(CLEAN_SVG);
    expect(container.querySelector('svg#raw')).toBeNull();
    expect(container.textContent).toContain('przed');
    expect(container.textContent).toContain('po');
  });

  it('configures mermaid once with the strict settings', () => {
    expect(mocks.mermaid.initialize).toHaveBeenCalledTimes(1);
    expect(mocks.mermaid.initialize).toHaveBeenCalledWith(expect.objectContaining({
      startOnLoad: false,
      securityLevel: 'strict',
      logLevel: 'error',
      maxTextSize: 5000,
      htmlLabels: false,
      flowchart: { htmlLabels: false },
    }));
  });

  it('detects the fence language case-insensitively', async () => {
    await renderMarkdown('```Mermaid\nflowchart TD\n  A --> B\n```');
    expect(mocks.mermaid.render).toHaveBeenCalledTimes(1);
  });

  it('shows the source and a notice when the diagram does not parse', async () => {
    mocks.mermaid.parse.mockResolvedValue(false);
    await renderMarkdown(`${fence('nonsense <b>x</b>')}\n\nreszta wpisu`);

    expect(mocks.mermaid.render).not.toHaveBeenCalled();
    expect(container.querySelector('.mermaid-diagram__notice').textContent).toBe(NOTICE);
    expect(container.querySelector('pre code').textContent).toBe('nonsense <b>x</b>');
    expect(container.querySelector('b')).toBeNull();
    expect(container.textContent).toContain('reszta wpisu');
  });

  it('never injects mermaid error text as HTML and removes leftover temp nodes', async () => {
    mocks.mermaid.render.mockImplementation(async (id) => {
      const leftover = document.createElement('div');
      leftover.id = `d${id}`;
      leftover.innerHTML = '<img src=x onerror=alert(1)>';
      document.body.appendChild(leftover);
      throw new Error('<img src=x onerror=alert(1)>');
    });
    await renderMarkdown(fence());

    expect(container.querySelector('.mermaid-diagram--fallback')).not.toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(document.body.querySelector('[id^="dmaq-mermaid-"]')).toBeNull();
  });

  it('falls back when rendering times out', async () => {
    vi.useFakeTimers();
    mocks.mermaid.render.mockReturnValue(new Promise(() => {}));
    await renderMarkdown(fence());
    expect(container.querySelector('.mermaid-diagram--loading')).not.toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(container.querySelector('.mermaid-diagram__notice').textContent).toBe(NOTICE);
  });

  it('falls back when the sanitizer leaves no SVG', async () => {
    mocks.purify.sanitize.mockReturnValue('');
    await renderMarkdown(fence());
    expect(container.querySelector('.mermaid-diagram--ready')).toBeNull();
    expect(container.querySelector('.mermaid-diagram__notice')).not.toBeNull();
  });

  it('renders at most 3 diagrams per entry; the rest stay code blocks with a notice', async () => {
    await renderMarkdown([fence(), fence(), fence(), fence('flowchart TD\n  X --> Y')].join('\n\n'));

    expect(mocks.mermaid.render).toHaveBeenCalledTimes(3);
    expect(container.querySelectorAll('.mermaid-diagram--ready')).toHaveLength(3);
    const fallback = container.querySelector('.mermaid-diagram--fallback');
    expect(fallback.querySelector('code').textContent).toBe('flowchart TD\n  X --> Y');
    expect(fallback.querySelector('.mermaid-diagram__notice').textContent).toContain('najwyżej 3');
  });

  it('does not render an oversized source', async () => {
    await renderNode(createElement(MermaidDiagram, { source: `flowchart TD\n${'A --> B\n'.repeat(300)}` }));
    expect(mocks.mermaid.parse).not.toHaveBeenCalled();
    expect(container.querySelector('.mermaid-diagram__notice').textContent).toBe(NOTICE);
  });

  it('keeps the entry readable when rendering fails after unmount', async () => {
    await renderMarkdown(fence());
    act(() => {
      root.render(createElement('p', null, 'inny'));
    });
    expect(container.textContent).toBe('inny');
  });
});
