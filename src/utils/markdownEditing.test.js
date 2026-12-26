/**
 * @file markdownEditing.test.js
 * @description Tests for the pure markdown editor toolbar and Enter-list transformations.
 */

import { describe, expect, it } from 'vitest';
import { applyFormat, buildDiagramTemplate, continueListOnEnter, FORMAT_KIND, insertImage, insertSnippet } from './markdownEditing.js';

const selected = (result) => result.text.slice(result.selStart, result.selEnd);

describe('applyFormat — inline', () => {
  it('wraps the selection in bold and keeps it selected', () => {
    const result = applyFormat('ala ma kota', 4, 6, FORMAT_KIND.bold);
    expect(result.text).toBe('ala **ma** kota');
    expect(selected(result)).toBe('ma');
  });

  it('toggles bold off when the markers surround the selection', () => {
    const result = applyFormat('ala **ma** kota', 6, 8, FORMAT_KIND.bold);
    expect(result.text).toBe('ala ma kota');
    expect(selected(result)).toBe('ma');
  });

  it('toggles bold off when the selection includes the markers', () => {
    const result = applyFormat('ala **ma** kota', 4, 10, FORMAT_KIND.bold);
    expect(result.text).toBe('ala ma kota');
    expect(selected(result)).toBe('ma');
  });

  it('inserts empty markers with the caret between them for an empty selection', () => {
    const result = applyFormat('ab', 1, 1, FORMAT_KIND.italic);
    expect(result.text).toBe('a**b');
    expect(result.selStart).toBe(2);
    expect(result.selEnd).toBe(2);
  });

  it('toggles empty markers off again', () => {
    const result = applyFormat('a****b', 3, 3, FORMAT_KIND.bold);
    expect(result.text).toBe('ab');
    expect(result.selStart).toBe(1);
  });

  it('does not unwrap bold when italic is applied inside it', () => {
    const result = applyFormat('**ma**', 2, 4, FORMAT_KIND.italic);
    expect(result.text).toBe('***ma***');
  });

  it('italic toggles off a single-star wrap', () => {
    expect(applyFormat('*ma*', 1, 3, FORMAT_KIND.italic).text).toBe('ma');
  });

  it('wraps strikethrough', () => {
    expect(applyFormat('ma', 0, 2, FORMAT_KIND.strike).text).toBe('~~ma~~');
  });

  it('handles selection edges (start and end of text) and reversed selections', () => {
    expect(applyFormat('ma', 0, 2, FORMAT_KIND.bold).text).toBe('**ma**');
    expect(applyFormat('ma', 2, 0, FORMAT_KIND.bold).text).toBe('**ma**');
    expect(applyFormat('ma', -5, 99, FORMAT_KIND.bold).text).toBe('**ma**');
  });

  it('uses inline code for a single line and a fenced block for several lines', () => {
    expect(applyFormat('x = 1', 0, 5, FORMAT_KIND.code).text).toBe('`x = 1`');
    const multi = applyFormat('a\nb', 0, 3, FORMAT_KIND.code);
    expect(multi.text).toBe('```\na\nb\n```');
    expect(selected(multi)).toBe('a\nb');
  });
});

describe('applyFormat — lines', () => {
  it('adds a heading and toggles it off', () => {
    const added = applyFormat('Tytuł', 0, 0, FORMAT_KIND.h2);
    expect(added.text).toBe('## Tytuł');
    expect(applyFormat(added.text, 0, 0, FORMAT_KIND.h2).text).toBe('Tytuł');
  });

  it('switches heading level instead of stacking', () => {
    expect(applyFormat('## Tytuł', 3, 3, FORMAT_KIND.h3).text).toBe('### Tytuł');
  });

  it('prefixes every line of a multi-line selection with a bullet, skipping blank lines', () => {
    const result = applyFormat('a\n\nb\nc', 0, 6, FORMAT_KIND.bulletList);
    expect(result.text).toBe('- a\n\n- b\n- c');
    expect(result.selStart).toBe(0);
    expect(result.selEnd).toBe(result.text.length);
  });

  it('numbers lines and toggles them off', () => {
    const numbered = applyFormat('a\nb\nc', 0, 5, FORMAT_KIND.numberedList);
    expect(numbered.text).toBe('1. a\n2. b\n3. c');
    expect(applyFormat(numbered.text, numbered.selStart, numbered.selEnd, FORMAT_KIND.numberedList).text).toBe('a\nb\nc');
  });

  it('converts a bullet list to a numbered list', () => {
    expect(applyFormat('- a\n- b', 0, 7, FORMAT_KIND.numberedList).text).toBe('1. a\n2. b');
  });

  it('quotes only the lines touched by the selection', () => {
    const result = applyFormat('a\nb\nc', 2, 3, FORMAT_KIND.quote);
    expect(result.text).toBe('a\n> b\nc');
  });

  it('keeps the caret on its line when nothing is selected', () => {
    const result = applyFormat('abc\ndef', 5, 5, FORMAT_KIND.bulletList);
    expect(result.text).toBe('abc\n- def');
    expect(result.selStart).toBe(7);
    expect(result.selEnd).toBe(7);
  });
});

describe('applyFormat — blocks and links', () => {
  it('wraps a selection in a link and selects the url placeholder', () => {
    const result = applyFormat('zobacz tutaj', 7, 12, FORMAT_KIND.link, { linkUrl: 'https://' });
    expect(result.text).toBe('zobacz [tutaj](https://)');
    expect(selected(result)).toBe('https://');
  });

  it('uses a selected url as the link target and selects the text placeholder', () => {
    const result = applyFormat('https://app.example.test', 0, 24, FORMAT_KIND.link, { linkText: 'tekst' });
    expect(result.text).toBe('[tekst](https://app.example.test)');
    expect(selected(result)).toBe('tekst');
  });

  it('inserts a link template for an empty selection', () => {
    const result = applyFormat('', 0, 0, FORMAT_KIND.link, { linkText: 'tekst' });
    expect(result.text).toBe('[tekst](https://)');
    expect(selected(result)).toBe('tekst');
  });

  it('wraps a code block on its own lines', () => {
    const result = applyFormat('wstęp kod', 6, 9, FORMAT_KIND.codeBlock);
    expect(result.text).toBe('wstęp \n```\nkod\n```');
    expect(selected(result)).toBe('kod');
  });

  it('creates an empty code block with the caret inside', () => {
    const result = applyFormat('', 0, 0, FORMAT_KIND.codeBlock);
    expect(result.text).toBe('```\n\n```');
    expect(result.selStart).toBe(4);
  });

  it('inserts a horizontal rule separated by blank lines so it is not a setext heading', () => {
    const result = applyFormat('akapit', 6, 6, FORMAT_KIND.rule);
    expect(result.text).toBe('akapit\n\n---\n');
    expect(result.selStart).toBe(result.text.length);
  });

  it('inserts the mermaid template at the caret', () => {
    const labels = { diagramStart: 'Start', diagramEnd: 'Koniec' };
    const result = applyFormat('', 0, 0, FORMAT_KIND.diagram, labels);
    expect(result.text).toBe(`${buildDiagramTemplate(labels)}\n`);
    expect(result.text.startsWith('```mermaid\nflowchart TD\n')).toBe(true);
    expect(selected(result)).toBe('flowchart TD\n  A[Start] --> B[Koniec]');
  });

  it('keeps blank lines around the diagram inside existing text', () => {
    const result = applyFormat('przed\npo', 5, 5, FORMAT_KIND.diagram);
    expect(result.text.startsWith('przed\n\n```mermaid')).toBe(true);
    expect(result.text.endsWith('```\n\npo')).toBe(true);
  });

  it('returns the text unchanged for an unknown kind', () => {
    expect(applyFormat('a', 0, 1, 'nope')).toEqual({ text: 'a', selStart: 0, selEnd: 1 });
  });
});

describe('continueListOnEnter', () => {
  it('inserts "- " on the next line after a bullet item', () => {
    const result = continueListOnEnter('- item', 6, 6);
    expect(result.text).toBe('- item\n- ');
    expect(result.selStart).toBe(9);
    expect(result.selEnd).toBe(9);
    expect(result.replacement).toBe('\n- ');
  });

  it('keeps the rest of a split bullet on the continued line', () => {
    const result = continueListOnEnter('- hello world', 7, 7);
    expect(result.text).toBe('- hello\n-  world');
    expect(result.selStart).toBe(10);
  });

  it('inserts the next number after an "N. " item', () => {
    expect(continueListOnEnter('1. one', 6, 6).text).toBe('1. one\n2. ');
    expect(continueListOnEnter('9. nine', 7, 7).text).toBe('9. nine\n10. ');
  });

  it('preserves indent when continuing a numbered list', () => {
    const result = continueListOnEnter('  2. nested', 11, 11);
    expect(result.text).toBe('  2. nested\n  3. ');
    expect(result.selStart).toBe(result.text.length);
  });

  it('continues a "> " quote on the next line', () => {
    const result = continueListOnEnter('> quoted', 8, 8);
    expect(result.text).toBe('> quoted\n> ');
    expect(result.selStart).toBe(11);
  });

  it('keeps nested quote markers when continuing', () => {
    expect(continueListOnEnter('> > deep', 8, 8).text).toBe('> > deep\n> > ');
  });

  it('removes the marker and exits an empty bullet item', () => {
    const result = continueListOnEnter('- item\n- ', 9, 9);
    expect(result.text).toBe('- item\n');
    expect(result.selStart).toBe(7);
    expect(result.replacement).toBe('');
  });

  it('keeps indent when exiting an empty nested bullet', () => {
    const result = continueListOnEnter('  - ', 4, 4);
    expect(result.text).toBe('  ');
    expect(result.selStart).toBe(2);
  });

  it('removes the marker and exits an empty numbered item', () => {
    const result = continueListOnEnter('1. one\n2. ', 10, 10);
    expect(result.text).toBe('1. one\n');
    expect(result.selStart).toBe(7);
  });

  it('peels one quote level on an empty quote line', () => {
    expect(continueListOnEnter('> ', 2, 2)).toEqual(expect.objectContaining({
      text: '',
      selStart: 0,
      selEnd: 0,
    }));
    expect(continueListOnEnter('> > ', 4, 4).text).toBe('> ');
  });

  it('does not intercept a selection, a caret inside the marker, or a non-list line', () => {
    expect(continueListOnEnter('- item', 2, 6)).toBeNull();
    expect(continueListOnEnter('- item', 1, 1)).toBeNull();
    expect(continueListOnEnter('plain', 5, 5)).toBeNull();
    expect(continueListOnEnter('* star', 6, 6)).toBeNull();
  });

  it('does not continue lists inside a fenced code block', () => {
    const text = '```\n- item\n```';
    expect(continueListOnEnter(text, 10, 10)).toBeNull();
  });
});

describe('insertImage', () => {
  it('inserts an image at the caret', () => {
    const result = insertImage('ab', 1, 1, { alt: 'Opis', src: 'https://app.example.test/a.png' });
    expect(result.text).toBe('a![Opis](https://app.example.test/a.png)b');
    expect(result.selStart).toBe(result.text.length - 1);
    expect(result.selEnd).toBe(result.selStart);
  });

  it('uses the selection as the alt text and replaces it', () => {
    const result = insertImage('zobacz wykres tutaj', 7, 13, { src: 'https://app.example.test/a.png' });
    expect(result.text).toBe('zobacz ![wykres](https://app.example.test/a.png) tutaj');
  });

  it('prefers an explicit alt over the selection', () => {
    expect(insertImage('x', 0, 1, { alt: 'inny', src: 'https://app.example.test/a.png' }).text)
      .toBe('![inny](https://app.example.test/a.png)');
  });

  it('removes brackets and newlines from the alt text', () => {
    const result = insertImage('', 0, 0, { alt: 'a [b]\nc', src: 'https://app.example.test/a.png' });
    expect(result.text).toBe('![a b c](https://app.example.test/a.png)');
  });

  it('percent-encodes characters that would break the markdown url', () => {
    const result = insertImage('', 0, 0, { alt: 'a', src: 'https://app.example.test/a (1).png' });
    expect(result.text).toBe('![a](https://app.example.test/a%20%281%29.png)');
  });
});

describe('insertSnippet', () => {
  it('inserts the snippet at the caret and places the caret after it', () => {
    const result = insertSnippet('ab', 1, 1, '[plik](/api/groups/1/attachments/x)');
    expect(result.text).toBe('a[plik](/api/groups/1/attachments/x)b');
    expect(result.selStart).toBe(1 + '[plik](/api/groups/1/attachments/x)'.length);
    expect(result.selEnd).toBe(result.selStart);
  });

  it('replaces the current selection with the snippet', () => {
    const result = insertSnippet('ala ma kota', 4, 6, '[pdf](/x)');
    expect(result.text).toBe('ala [pdf](/x) kota');
    expect(result.selStart).toBe(4 + '[pdf](/x)'.length);
  });
});
