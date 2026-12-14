/**
 * @file markdownToPlainText.test.js
 * @description Tests for stripping post markdown to text used by the sentence counter.
 */

import { describe, expect, it } from 'vitest';
import { countSentences } from './countSentences.js';
import { markdownToPlainText } from './markdownToPlainText.js';

describe('markdownToPlainText', () => {
  it('leaves legacy plain text unchanged', () => {
    const text = 'Witajcie na zajęciach. Proszę przynieść laptopy!\nDo zobaczenia…';
    expect(markdownToPlainText(text)).toBe(text);
  });

  it('strips inline formatting', () => {
    expect(markdownToPlainText('**gruby** *kursywa* ~~skreślony~~ `kod` [link](https://app.example.test).'))
      .toBe('gruby kursywa skreślony kod link.');
  });

  it('keeps snake_case and plain asterisks intact', () => {
    expect(markdownToPlainText('zmienna snake_case_name i 2 * 3 = 6.')).toBe('zmienna snake_case_name i 2 * 3 = 6.');
  });

  it('drops images including their alt text', () => {
    expect(markdownToPlainText('Przed ![Duży alt. Tekst.](https://app.example.test/a.png) po.')).toBe('Przed  po.');
    expect(countSentences(markdownToPlainText('![Alt. Jeszcze. Więcej.](drive:x)'))).toBe(0);
  });

  it('strips headings, lists, quotes and rules', () => {
    expect(markdownToPlainText('# Tytuł\n- a\n* b\n1. c\n> cytat\n---')).toBe('Tytuł\na\nb\nc\ncytat');
  });

  it('counts a code fence and a mermaid block as one sentence each', () => {
    const source = 'Intro.\n```js\nconst a = 1. 2. 3.\n```\n```mermaid\nflowchart TD\nA-->B\n```';
    expect(countSentences(markdownToPlainText(source))).toBe(3);
  });

  it('handles an unclosed fence', () => {
    expect(markdownToPlainText('a.\n```\nnie zamknięty. kod.')).toBe('a.\ncode.');
  });

  it('flattens tables and removes the separator row', () => {
    expect(markdownToPlainText('| a | b |\n|---|:-:|\n| 1 | 2 |')).toBe('a b\n1 2');
  });

  it('strips raw html tags and comments', () => {
    expect(markdownToPlainText('<b>x</b> <!-- ukryte --> y')).toBe('x  y');
  });

  it('handles empty and nullish input', () => {
    expect(markdownToPlainText('')).toBe('');
    expect(markdownToPlainText(null)).toBe('');
  });
});
