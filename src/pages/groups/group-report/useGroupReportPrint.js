/**
 * @file useGroupReportPrint.js
 * @description Tryb drukowania raportu grupy: stan `isPrinting`, klasa na `<html>` i tytuł dokumentu (domyślna nazwa PDF).
 * Włączany przyciskiem Drukuj (`flushSync` przed `window.print()`) oraz zdarzeniem `beforeprint` (Ctrl/Cmd+P),
 * wyłączany przez `afterprint`.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { PRINTING_ROOT_CLASS } from './groupReportConstants.js';

/**
 * @param {string} documentTitle title shown while printing (file name base); empty keeps the current title
 * @returns {{ isPrinting: boolean, print: () => void }}
 */
export default function useGroupReportPrint(documentTitle) {
  const [isPrinting, setIsPrinting] = useState(false);
  const savedTitleRef = useRef(null);
  const documentTitleRef = useRef(documentTitle);
  documentTitleRef.current = documentTitle;

  const startPrinting = useCallback(() => {
    if (savedTitleRef.current === null) {
      savedTitleRef.current = document.title;
    }
    if (documentTitleRef.current) {
      document.title = documentTitleRef.current;
    }
    document.documentElement.classList.add(PRINTING_ROOT_CLASS);
    flushSync(() => setIsPrinting(true));
  }, []);

  const stopPrinting = useCallback(() => {
    if (savedTitleRef.current !== null) {
      document.title = savedTitleRef.current;
      savedTitleRef.current = null;
    }
    document.documentElement.classList.remove(PRINTING_ROOT_CLASS);
    setIsPrinting(false);
  }, []);

  useEffect(() => {
    window.addEventListener('beforeprint', startPrinting);
    window.addEventListener('afterprint', stopPrinting);
    return () => {
      window.removeEventListener('beforeprint', startPrinting);
      window.removeEventListener('afterprint', stopPrinting);
      stopPrinting();
    };
  }, [startPrinting, stopPrinting]);

  const print = useCallback(() => {
    startPrinting();
    window.print();
  }, [startPrinting]);

  return { isPrinting, print };
}
