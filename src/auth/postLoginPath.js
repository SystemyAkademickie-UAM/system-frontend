/**
 * @file postLoginPath.js
 * @description Decyzja, dokąd przekierować użytkownika po zakończeniu logowania i kreatora rejestracji.
 */

import { homePath, joinByQrPath, loginPath } from '../routes/pathRegistry.js';

/**
 * Oczekujące dołączenie z QR ma pierwszeństwo, potem trasa z `location.state.from`, na końcu strona główna.
 *
 * @param {{ fromPathname?: unknown, pendingToken?: string | null }} input
 * @returns {string}
 */
export function resolvePostLoginPath({ fromPathname, pendingToken }) {
  if (pendingToken) {
    return joinByQrPath(pendingToken);
  }
  const isInternalPath = typeof fromPathname === 'string'
    && fromPathname.startsWith('/')
    && !fromPathname.startsWith('//')
    && fromPathname !== loginPath();
  return isInternalPath ? fromPathname : homePath();
}
