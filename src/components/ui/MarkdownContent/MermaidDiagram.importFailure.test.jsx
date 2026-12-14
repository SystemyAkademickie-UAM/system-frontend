/**
 * @file MermaidDiagram.importFailure.test.jsx
 * @description A failing dynamic import of mermaid degrades to the code block with a notice.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('mermaid', () => {
  throw new Error('chunk failed to load');
});

vi.mock('../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => 'english',
}));

import MarkdownContent from './MarkdownContent.jsx';

describe('MermaidDiagram — import failure', () => {
  let container;
  let root;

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

  it('shows the source and the English notice, and the rest of the entry', async () => {
    await act(async () => {
      root.render(createElement(MarkdownContent, { source: '**ważne**\n\n```mermaid\nflowchart TD\n  A --> B\n```' }));
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(container.querySelector('strong').textContent).toBe('ważne');
    expect(container.querySelector('.mermaid-diagram__notice').textContent).toBe('Could not render the diagram');
    expect(container.querySelector('pre code').textContent).toBe('flowchart TD\n  A --> B');
  });
});
