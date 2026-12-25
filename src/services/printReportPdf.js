/**
 * @file printReportPdf.js
 * @description Drukuje blob PDF w ukrytej ramce na bieżącej stronie; Safari dostaje kartę albo pobranie.
 */

export const PRINT_IFRAME_ID = 'maq-report-print-frame';
export const PRINT_CLEANUP_TIMEOUT_MS = 60000;
const PRINT_FRAME_SIZE_PX = '1px';

let cleanupTimerId = 0;
let activeObjectUrl = null;

function revokeActiveUrl() {
  if (activeObjectUrl === null) {
    return;
  }
  URL.revokeObjectURL(activeObjectUrl);
  activeObjectUrl = null;
}

function removePrintFrame() {
  document.getElementById(PRINT_IFRAME_ID)?.remove();
  if (cleanupTimerId !== 0) {
    window.clearTimeout(cleanupTimerId);
    cleanupTimerId = 0;
  }
  revokeActiveUrl();
}

function downloadBlob(blob, filename) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

function fallbackOpenOrDownload(blob, filename, objectUrl) {
  const opened = window.open(objectUrl, '_blank');
  if (opened) {
    return 'tab';
  }
  downloadBlob(blob, filename);
  return 'download';
}

/**
 * @param {Blob} blob
 * @param {string} filename
 * @returns {Promise<'printed' | 'tab' | 'download'>}
 */
export function printReportPdfBlob(blob, filename) {
  removePrintFrame();
  const objectUrl = URL.createObjectURL(blob);
  activeObjectUrl = objectUrl;

  return new Promise((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.id = PRINT_IFRAME_ID;
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = PRINT_FRAME_SIZE_PX;
    iframe.style.height = PRINT_FRAME_SIZE_PX;
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';

    const finishFallback = () => {
      const result = fallbackOpenOrDownload(blob, filename, objectUrl);
      iframe.remove();
      resolve(result);
    };

    let printStarted = false;
    iframe.addEventListener('load', () => {
      if (printStarted || !String(iframe.src).startsWith('blob:')) {
        return;
      }
      printStarted = true;
      try {
        const frameWindow = iframe.contentWindow;
        if (!frameWindow || typeof frameWindow.print !== 'function') {
          finishFallback();
          return;
        }
        const cleanup = () => {
          removePrintFrame();
        };
        frameWindow.addEventListener('afterprint', cleanup);
        cleanupTimerId = window.setTimeout(cleanup, PRINT_CLEANUP_TIMEOUT_MS);
        frameWindow.focus();
        frameWindow.print();
        resolve('printed');
      } catch {
        finishFallback();
      }
    });

    iframe.addEventListener('error', () => {
      finishFallback();
    });

    iframe.src = objectUrl;
    document.body.appendChild(iframe);
  });
}
