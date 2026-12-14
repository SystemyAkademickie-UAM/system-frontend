import { beforeEach, describe, expect, it } from 'vitest';
import { PENDING_JOIN_SESSION_KEY } from '../constants/browserId.constants.js';
import { PENDING_JOIN_TTL_MS } from '../constants/joinToken.constants.js';
import { clearPendingJoin, readPendingJoin, savePendingJoin } from './pendingJoin.js';

const TOKEN = 'AbCdEfGhIjKlMnOpQrSt_-0123456789abcdefghi';
const NOW = 1_800_000_000_000;

describe('pendingJoin', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('saves and reads a valid token', () => {
    expect(savePendingJoin(TOKEN, NOW)).toBe(true);
    expect(readPendingJoin(NOW + 1_000)).toBe(TOKEN);
  });

  it('is still valid exactly at the 30 minute TTL and expired right after it', () => {
    savePendingJoin(TOKEN, NOW);

    expect(readPendingJoin(NOW + PENDING_JOIN_TTL_MS)).toBe(TOKEN);
    expect(readPendingJoin(NOW + PENDING_JOIN_TTL_MS + 1)).toBeNull();
    expect(window.sessionStorage.getItem(PENDING_JOIN_SESSION_KEY)).toBeNull();
  });

  it.each([
    ['too short', 'abc'],
    ['illegal characters', `${TOKEN}/../evil`],
    ['an absolute URL', 'https://evil.example/login-aaaaaaaaaaaa'],
    ['markup', '<script>alert(1)</script>aaaaaaaaaa'],
    ['too long', 'a'.repeat(129)],
  ])('refuses to save a token that is %s', (_label, token) => {
    expect(savePendingJoin(token, NOW)).toBe(false);
    expect(window.sessionStorage.getItem(PENDING_JOIN_SESSION_KEY)).toBeNull();
  });

  it('ignores and removes a tampered stored value', () => {
    window.sessionStorage.setItem(
      PENDING_JOIN_SESSION_KEY,
      JSON.stringify({ token: 'javascript:alert(1)', savedAt: NOW }),
    );

    expect(readPendingJoin(NOW)).toBeNull();
    expect(window.sessionStorage.getItem(PENDING_JOIN_SESSION_KEY)).toBeNull();
  });

  it('ignores non-JSON values and entries dated in the future', () => {
    window.sessionStorage.setItem(PENDING_JOIN_SESSION_KEY, 'not json');
    expect(readPendingJoin(NOW)).toBeNull();

    window.sessionStorage.setItem(PENDING_JOIN_SESSION_KEY, JSON.stringify({ token: TOKEN, savedAt: NOW + 5_000 }));
    expect(readPendingJoin(NOW)).toBeNull();
  });

  it('clears the pending join', () => {
    savePendingJoin(TOKEN, NOW);
    clearPendingJoin();

    expect(readPendingJoin(NOW)).toBeNull();
  });

  it('returns null when nothing is stored', () => {
    expect(readPendingJoin(NOW)).toBeNull();
  });
});
