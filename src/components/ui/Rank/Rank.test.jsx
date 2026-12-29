/**
 * @file Rank.test.jsx
 * @description Tests for Rank card labels ("Opis fabularny", "Opis dydaktyczny") and optional descriptions.
 */

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../Currency/CurrencyDisplay.jsx', () => ({
  default: ({ amount }) => createElement('span', { 'data-testid': 'currency-display' }, String(amount)),
}));

vi.mock('../AssetSvg/AssetSvg.jsx', () => ({
  default: () => null,
}));

import Rank from './Rank.jsx';

describe('Rank card descriptions and labels', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = 'CURRENTLANGUAGE=polish';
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

  it('renders both story and didactic descriptions with unified Polish labels (never "Status fabularny")', () => {
    act(() => {
      root.render(
        createElement(Rank, {
          name: 'Adept',
          costAmount: 100,
          storyDescription: 'Pierwszy stopień wtajemniczenia.',
          didacticDescription: 'Zaliczony moduł podstawowy.',
          shopItems: ['Przedmiot A'],
        }),
      );
    });

    const text = container.textContent ?? '';
    expect(text).toContain('Opis fabularny');
    expect(text).toContain('Pierwszy stopień wtajemniczenia.');
    expect(text).toContain('Opis dydaktyczny');
    expect(text).toContain('Zaliczony moduł podstawowy.');
    expect(text).not.toContain('Status fabularny');
  });

  it('renders English labels when language cookie is english', () => {
    document.cookie = 'CURRENTLANGUAGE=english';

    act(() => {
      root.render(
        createElement(Rank, {
          name: 'Master',
          costAmount: 500,
          storyDescription: 'Leader of the guild.',
          didacticDescription: 'Completed all labs.',
        }),
      );
    });

    const text = container.textContent ?? '';
    expect(text).toContain('Story description');
    expect(text).toContain('Didactic description');
    expect(text).not.toContain('Story status');
  });

  it('collapses description column cleanly when both descriptions are empty', () => {
    act(() => {
      root.render(
        createElement(Rank, {
          name: 'Nowicjusz',
          costAmount: 0,
          storyDescription: '',
          didacticDescription: '',
        }),
      );
    });

    const text = container.textContent ?? '';
    expect(text).toContain('Nowicjusz');
    expect(text).not.toContain('Opis fabularny');
    expect(text).not.toContain('Opis dydaktyczny');
    expect(container.querySelector('.maq-rank__descriptions')).toBeNull();
    expect(container.querySelector('.maq-rank__columns--no-descriptions')).not.toBeNull();
  });
});
