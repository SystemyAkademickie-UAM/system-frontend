/**
 * @file StatisticsContent.jsx
 * @description Główny komponent widoku strony dla obszaru StatisticsContent.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import StatisticsContentContent from './StatisticsContentContent.jsx';

// === ZBIERANIE STATYSTYK (OSOBA NADZORUJĄCA / ADMINISTRUJĄCA: /statistics) ===
/**
 * Rola: Osoba nadzorująca (statystyki globalne organizacji) oraz Osoba administrująca (statystyki własnej organizacji).
 * Ścieżka: /statistics.
 * Uprawnienia:
 * - Osoba nadzorująca: agregacja i zbieranie wskaźników w przekroju wszystkich organizacji
 * - Osoba administrująca: analityka logowań, aktywności grup i postępów w obrębie organizacji
 */
export default function StatisticsContent() {

  // === RENDEROWANIE WIDOKU ===
  return (
    <StatisticsContentContent />
  );
}
