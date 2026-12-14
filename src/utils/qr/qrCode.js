/**
 * @file qrCode.js
 * @description Generowanie kodu QR po stronie klienta (biblioteka `qrcode` ładowana leniwie).
 * Dane nigdy nie opuszczają przeglądarki.
 */

import {
  QR_DARK_COLOR,
  QR_ERROR_CORRECTION_LEVEL,
  QR_LIGHT_COLOR,
  QR_PNG_MIN_SIZE_PX,
  QR_QUIET_ZONE_MODULES,
} from '../../constants/joinToken.constants.js';

const TRAILING_SLASHES = /\/+$/;

/**
 * Buduje link dołączania `<origin>/join/<token>`.
 *
 * @param {string} origin - np. `window.location.origin`
 * @param {string} token
 * @returns {string}
 */
export function buildJoinUrl(origin, token) {
  return `${String(origin).trim().replace(TRAILING_SLASHES, '')}/join/${encodeURIComponent(token)}`;
}

/** @returns {Promise<import('qrcode')>} */
async function loadQrLibrary() {
  const module = await import('qrcode');
  return module.default ?? module;
}

/** @param {number} [width] */
function buildRenderOptions(width) {
  return {
    errorCorrectionLevel: QR_ERROR_CORRECTION_LEVEL,
    margin: QR_QUIET_ZONE_MODULES,
    color: { dark: QR_DARK_COLOR, light: QR_LIGHT_COLOR },
    ...(width ? { width } : {}),
  };
}

/**
 * Zwraca znacznik SVG (ECC M, cisza ≥ 4 moduły, czarne moduły na białym tle).
 *
 * @param {string} url
 * @returns {Promise<string>}
 */
export async function renderQrSvg(url) {
  const qrLibrary = await loadQrLibrary();
  return qrLibrary.toString(url, { ...buildRenderOptions(), type: 'svg' });
}

/**
 * Zwraca PNG (Blob) o boku co najmniej `QR_PNG_MIN_SIZE_PX`.
 *
 * @param {string} url
 * @param {number} [size]
 * @returns {Promise<Blob>}
 */
export async function renderQrPng(url, size = QR_PNG_MIN_SIZE_PX) {
  const qrLibrary = await loadQrLibrary();
  const canvas = document.createElement('canvas');
  await qrLibrary.toCanvas(canvas, url, buildRenderOptions(Math.max(size, QR_PNG_MIN_SIZE_PX)));
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('QR PNG rendering failed'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}
