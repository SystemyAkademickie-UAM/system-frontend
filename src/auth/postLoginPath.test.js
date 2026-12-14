import { describe, expect, it } from 'vitest';
import { resolvePostLoginPath } from './postLoginPath.js';

const TOKEN = 'AbCdEfGhIjKlMnOpQrSt_-0123456789abcdefghi';

describe('resolvePostLoginPath', () => {
  it('sends the user to the pending QR join first', () => {
    expect(resolvePostLoginPath({ fromPathname: '/groups/100001', pendingToken: TOKEN })).toBe(`/join/${TOKEN}`);
  });

  it('falls back to the in-app origin route', () => {
    expect(resolvePostLoginPath({ fromPathname: '/groups/100001/home', pendingToken: null })).toBe('/groups/100001/home');
  });

  it('falls back to home without a pending join or origin route', () => {
    expect(resolvePostLoginPath({ fromPathname: undefined, pendingToken: null })).toBe('/');
  });

  it.each([
    ['the login page itself', '/login'],
    ['a protocol-relative URL', '//evil.example'],
    ['an absolute URL', 'https://evil.example'],
    ['a non-string', 42],
  ])('ignores %s as an origin route', (_label, fromPathname) => {
    expect(resolvePostLoginPath({ fromPathname, pendingToken: null })).toBe('/');
  });
});
