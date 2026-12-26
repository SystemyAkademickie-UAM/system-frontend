/**
 * @file MarkdownEditor.test.jsx
 * @description Tests for the markdown editor: toolbar, shortcuts, Enter lists, tabs, counter and image dialog.
 */

import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../utils/LANGUAGECOOKIE.js', () => ({
  READLANGUAGECOOKIE: () => 'polish',
}));

import MarkdownEditor from './MarkdownEditor.jsx';

const IMAGE_URL = 'https://app.example.test/a.png';

function ControlledEditor({ initial = '', maxLength, onValue, groupId }) {
  const [value, setValue] = useState(initial);
  onValue?.(value);
  return createElement(MarkdownEditor, { id: 'editor', value, onChange: setValue, maxLength, groupId });
}

describe('MarkdownEditor', () => {
  let container;
  let root;
  let latestValue;

  const mount = (props = {}) => {
    act(() => {
      root.render(createElement(ControlledEditor, { ...props, onValue: (value) => { latestValue = value; } }));
    });
  };

  const textarea = () => container.querySelector('textarea');
  const tool = (action) => container.querySelector(`[data-action="${action}"]`);

  const select = (start, end) => {
    textarea().focus();
    textarea().setSelectionRange(start, end);
  };

  const type = (value) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    act(() => {
      setter.call(textarea(), value);
      textarea().dispatchEvent(new Event('input', { bubbles: true }));
    });
  };

  const setInput = (input, value) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    act(() => {
      setter.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };

  const click = (element) => {
    act(() => {
      element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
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

  it('gives every toolbar button an accessible name', () => {
    mount();
    const buttons = container.querySelectorAll('[role="toolbar"] button');
    expect(buttons.length).toBe(14);
    for (const button of buttons) {
      expect(button.getAttribute('aria-label')).toBeTruthy();
    }
    expect(tool('bold').getAttribute('aria-label')).toBe('Pogrubienie (Ctrl+B)');
  });

  it('omits the attach-file button when groupId is not passed', () => {
    mount();
    expect(tool('attach')).toBeNull();
  });

  it('shows the attach-file button next to the image button when groupId is passed', () => {
    mount({ groupId: 12 });
    const attach = tool('attach');
    expect(attach).not.toBeNull();
    expect(attach.getAttribute('aria-label')).toBe('Załącz plik');
    const actions = Array.from(container.querySelectorAll('[role="toolbar"] button')).map((button) => button.getAttribute('data-action'));
    expect(actions.indexOf('attach')).toBe(actions.indexOf('image') + 1);
  });

  it('uses monochrome svg icons instead of emoji for link, image and diagram', () => {
    mount();
    for (const action of ['link', 'image', 'diagram']) {
      const icon = tool(action).querySelector('svg');
      expect(icon).not.toBeNull();
      expect(icon.getAttribute('stroke')).toBe('currentColor');
      expect(tool(action).textContent).toBe('');
    }
  });

  it('wraps the selection when a toolbar button is clicked and keeps it selected', () => {
    mount({ initial: 'ala ma kota' });
    select(4, 6);
    click(tool('bold'));

    expect(latestValue).toBe('ala **ma** kota');
    expect(textarea().value).toBe('ala **ma** kota');
    expect(textarea().selectionStart).toBe(6);
    expect(textarea().selectionEnd).toBe(8);
  });

  it('inserts a diagram template with the mermaid fence', () => {
    mount();
    click(tool('diagram'));
    expect(latestValue.startsWith('```mermaid\nflowchart TD\n')).toBe(true);
  });

  it('applies Ctrl+B / Ctrl+I / Cmd+K shortcuts and prevents the browser default', () => {
    mount({ initial: 'tekst' });
    select(0, 5);

    const press = (init) => {
      const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
      act(() => {
        textarea().dispatchEvent(event);
      });
      return event;
    };

    expect(press({ key: 'b', ctrlKey: true }).defaultPrevented).toBe(true);
    expect(latestValue).toBe('**tekst**');

    select(0, latestValue.length);
    press({ key: 'i', ctrlKey: true });
    expect(latestValue).toBe('***tekst***');

    type('link');
    select(0, 4);
    press({ key: 'k', metaKey: true });
    expect(latestValue).toBe('[link](https://)');
  });

  it('ignores plain keys', () => {
    mount({ initial: 'a' });
    select(0, 1);
    const event = new KeyboardEvent('keydown', { key: 'b', bubbles: true, cancelable: true });
    act(() => {
      textarea().dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(false);
    expect(latestValue).toBe('a');
  });

  it('switches to a rendered preview and back, keeping the text', () => {
    mount({ initial: '**gruby**\n\n```mermaid\nflowchart TD\n```' });
    const [writeTab, previewTab] = container.querySelectorAll('.markdown-editor__tabs [role="tab"]');
    expect(writeTab.getAttribute('aria-selected')).toBe('true');

    click(previewTab);
    expect(textarea()).toBeNull();
    expect(container.querySelector('.markdown-content--preview strong').textContent).toBe('gruby');
    expect(tool('bold').disabled).toBe(true);

    click(writeTab);
    expect(textarea().value).toBe('**gruby**\n\n```mermaid\nflowchart TD\n```');
    expect(tool('bold').disabled).toBe(false);
  });

  it('shows a hint for an empty preview', () => {
    mount();
    click(container.querySelectorAll('.markdown-editor__tabs [role="tab"]')[1]);
    expect(container.querySelector('.markdown-editor__preview-empty').textContent).toBe('Nic do wyświetlenia.');
  });

  it('shows used/max in the counter and flags the limit without an error', () => {
    mount({ initial: 'abcde', maxLength: 5 });
    const counter = container.querySelector('.maq-char-counter');
    expect(counter.textContent).toBe('5/5');
    expect(counter.className).toContain('maq-char-counter--limit');
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(textarea().getAttribute('aria-invalid')).toBeNull();
  });

  it('flags text over the limit', () => {
    mount({ initial: 'abcdef', maxLength: 5 });
    expect(container.querySelector('.maq-char-counter').textContent).toBe('6/5');
    expect(container.querySelector('[role="alert"]').textContent).toBe('Przekroczono limit znaków.');
    expect(textarea().getAttribute('aria-invalid')).toBe('true');
  });

  describe('image dialog', () => {
    const dialog = () => document.body.querySelector('[role="dialog"]');
    const insertButton = () => Array.from(dialog().querySelectorAll('button')).find((button) => button.textContent === 'Wstaw');

    it('rejects non-https addresses with an inline error and a disabled Insert', () => {
      mount({ initial: 'x' });
      click(tool('image'));
      expect(dialog()).not.toBeNull();
      expect(dialog().querySelector('[role="tab"]').textContent).toBe('Z internetu');

      setInput(dialog().querySelector('#markdown-image-url'), 'http://app.example.test/a.png');
      expect(dialog().querySelector('[role="alert"]').textContent).toBe('Adres musi zaczynać się od https://');
      expect(insertButton().disabled).toBe(true);
      expect(dialog().querySelector('[data-testid="image-insert-preview"] img')).toBeNull();
    });

    it('previews the image, shows the placeholder for a dead url and inserts markdown at the caret', () => {
      mount({ initial: 'ab' });
      select(1, 1);
      click(tool('image'));

      setInput(dialog().querySelector('#markdown-image-url'), IMAGE_URL);
      setInput(dialog().querySelector('#markdown-image-alt'), 'Wykres [1]');

      const preview = dialog().querySelector('[data-testid="image-insert-preview"] img');
      expect(preview.getAttribute('src')).toBe(IMAGE_URL);
      expect(preview.getAttribute('referrerpolicy')).toBe('no-referrer');

      act(() => {
        preview.dispatchEvent(new Event('error'));
      });
      expect(dialog().querySelector('[data-testid="image-insert-preview"]').textContent).toContain('Obraz niedostępny');

      expect(insertButton().disabled).toBe(false);
      click(insertButton());

      expect(latestValue).toBe(`a![Wykres 1](${IMAGE_URL})b`);
      expect(dialog()).toBeNull();
    });

    it('uses the selected text as the initial alt text', () => {
      mount({ initial: 'zobacz wykres' });
      select(7, 13);
      click(tool('image'));
      expect(dialog().querySelector('#markdown-image-alt').value).toBe('wykres');
    });

    it('closes only the dialog on Escape', () => {
      mount({ initial: 'x' });
      click(tool('image'));
      act(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });
      expect(dialog()).toBeNull();
      expect(textarea()).not.toBeNull();
    });
  });

  describe('Enter list continuation', () => {
    const pressEnter = (init = {}) => {
      const event = new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
        ...init,
      });
      act(() => {
        textarea().dispatchEvent(event);
      });
      return event;
    };

    it('continues a bullet list and leaves the caret after the new marker', () => {
      mount({ initial: '- item' });
      select(6, 6);
      expect(pressEnter().defaultPrevented).toBe(true);
      expect(latestValue).toBe('- item\n- ');
      expect(textarea().selectionStart).toBe(9);
      expect(textarea().selectionEnd).toBe(9);
    });

    it('continues a numbered list with N+1', () => {
      mount({ initial: '1. one' });
      select(6, 6);
      pressEnter();
      expect(latestValue).toBe('1. one\n2. ');
      expect(textarea().selectionStart).toBe(10);
    });

    it('continues a quote', () => {
      mount({ initial: '> quoted' });
      select(8, 8);
      pressEnter();
      expect(latestValue).toBe('> quoted\n> ');
    });

    it('exits an empty list item by removing the marker', () => {
      mount({ initial: '- item\n- ' });
      select(9, 9);
      pressEnter();
      expect(latestValue).toBe('- item\n');
      expect(textarea().selectionStart).toBe(7);
    });

    it('lets Shift+Enter insert a plain newline', () => {
      mount({ initial: '- item' });
      select(6, 6);
      expect(pressEnter({ shiftKey: true }).defaultPrevented).toBe(false);
      expect(latestValue).toBe('- item');
    });

    it('lets Enter insert a plain newline outside a list', () => {
      mount({ initial: 'plain' });
      select(5, 5);
      expect(pressEnter().defaultPrevented).toBe(false);
      expect(latestValue).toBe('plain');
    });

    it('applies the edit through setRangeText so the textarea undo stack can record it', () => {
      mount({ initial: '- a' });
      select(3, 3);
      const setRangeText = vi.spyOn(textarea(), 'setRangeText');
      pressEnter();
      expect(setRangeText).toHaveBeenCalledWith('\n- ', 3, 3, 'end');
      expect(latestValue).toBe('- a\n- ');
      setRangeText.mockRestore();
    });
  });
});
