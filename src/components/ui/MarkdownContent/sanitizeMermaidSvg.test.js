/**
 * @file sanitizeMermaidSvg.test.js
 * @description Hostile SVG must lose everything executable or remote; ordinary diagram markup stays.
 */

import DOMPurify from 'dompurify';
import { describe, expect, it } from 'vitest';
import { sanitizeMermaidSvg } from './sanitizeMermaidSvg.js';

const HOSTILE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" id="m1" viewBox="0 0 10 10" onload="alert(1)">
<script>alert(1)</script>
<foreignObject><div onclick="alert(1)">x</div><iframe src="https://app.example.test"></iframe></foreignObject>
<a href="javascript:alert(1)"><text>klik</text></a>
<rect onclick="alert(1)" onerror="alert(1)" width="1" height="1" style="fill:url(https://app.example.test/t.svg#a)"/>
<image href="https://app.example.test/track.png"/>
<use href="https://app.example.test/x.svg#a"/>
<style>.x{fill:url(https://app.example.test/t.svg#a)} @import url(https://app.example.test/a.css);</style>
</svg>`;

const DIAGRAM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" id="m1" viewBox="0 0 10 10">
<style>#m1{font-family:sans-serif} #m1 .node rect{fill:#eee;} #m1 .arrow{marker-end:url(#arrow)}</style>
<defs><marker id="arrow" markerWidth="8"><path d="M0 0L8 4L0 8z"/></marker></defs>
<g class="node default" transform="translate(1,2)"><rect class="basic" style="fill:#f00" width="5" height="5"/><text><tspan x="0" dy="1em">Start</tspan></text></g>
<path class="arrow" d="M0 0L5 5" marker-end="url(#arrow)"/>
</svg>`;

describe('sanitizeMermaidSvg', () => {
  it('removes scripts, handlers, foreignObject, javascript: links and remote references', () => {
    const output = sanitizeMermaidSvg(DOMPurify, HOSTILE_SVG);
    const holder = document.createElement('div');
    holder.innerHTML = output;

    expect(holder.querySelector('svg')).not.toBeNull();
    expect(holder.querySelector('script, foreignObject, iframe, image, use')).toBeNull();
    expect(output).not.toMatch(/javascript:/i);
    expect(output).not.toMatch(/onload|onclick|onerror/i);
    expect(output).not.toMatch(/https:\/\/app\.example\.test/);
    expect(output).not.toMatch(/@import/);
    expect(holder.querySelector('a')?.hasAttribute('href') ?? false).toBe(false);
  });

  it('keeps ordinary diagram markup, styles and local url(#id) references', () => {
    const output = sanitizeMermaidSvg(DOMPurify, DIAGRAM_SVG);
    expect(output).toContain('Start');
    expect(output).toContain('marker-end="url(#arrow)"');
    expect(output).toContain('fill:#eee');
    expect(output).toContain('style="fill:#f00"');
    expect(output).toContain('<marker');
  });

  it('removes its hooks afterwards so later sanitizing is unaffected', () => {
    sanitizeMermaidSvg(DOMPurify, DIAGRAM_SVG);
    const plain = DOMPurify.sanitize('<p style="background:url(https://app.example.test/a.png)">x</p>');
    expect(plain).toContain('url(https://app.example.test/a.png)');
  });

  it('returns an empty string when nothing survives', () => {
    expect(sanitizeMermaidSvg(DOMPurify, '<script>alert(1)</script>')).toBe('');
  });
});
