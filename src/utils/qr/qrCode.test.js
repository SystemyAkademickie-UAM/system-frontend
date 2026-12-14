import { describe, expect, it } from 'vitest';
import { QR_DARK_COLOR, QR_LIGHT_COLOR } from '../../constants/joinToken.constants.js';
import { buildJoinUrl, renderQrSvg } from './qrCode.js';

const ORIGIN = 'https://app.example.test';
const TOKEN = 'AbCdEfGhIjKlMnOpQrSt_-0123456789abcdefghi';

describe('buildJoinUrl', () => {
  it('joins origin and token', () => {
    expect(buildJoinUrl(ORIGIN, TOKEN)).toBe(`${ORIGIN}/join/${TOKEN}`);
  });

  it('trims trailing slashes and whitespace from the origin', () => {
    expect(buildJoinUrl(` ${ORIGIN}// `, TOKEN)).toBe(`${ORIGIN}/join/${TOKEN}`);
  });

  it('percent-encodes the token', () => {
    expect(buildJoinUrl(ORIGIN, 'a/b c?d')).toBe(`${ORIGIN}/join/a%2Fb%20c%3Fd`);
  });
});

describe('renderQrSvg', () => {
  it('renders dark modules on white with a quiet zone and no external references', async () => {
    const svg = await renderQrSvg(buildJoinUrl(ORIGIN, TOKEN));
    const withoutNamespace = svg.replace('xmlns="http://www.w3.org/2000/svg"', '');

    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.toLowerCase()).toContain(QR_LIGHT_COLOR);
    expect(svg.toLowerCase()).toContain(QR_DARK_COLOR);
    expect(withoutNamespace).not.toMatch(/https?:|href|url\(|<image|<script|<use|<foreignObject|xlink/i);
  });

  it('leaves at least four quiet-zone modules around the symbol', async () => {
    const svg = await renderQrSvg(buildJoinUrl(ORIGIN, TOKEN));
    const viewBoxSize = Number(/viewBox="0 0 (\d+) \d+"/.exec(svg)?.[1]);
    const darkPath = /stroke="#000000" d="([^"]+)"/.exec(svg)[1];
    const rowStarts = [...darkPath.matchAll(/M(\d+) /g)].map((match) => Number(match[1]));

    expect(viewBoxSize).toBeGreaterThan(0);
    expect(Math.min(...rowStarts)).toBeGreaterThanOrEqual(4);
  });
});
