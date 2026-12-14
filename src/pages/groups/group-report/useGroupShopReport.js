/**
 * @file useGroupShopReport.js
 * @description Raport sklepu grupy pobierany w tle po wczytaniu raportu głównego (jednokrotnie; ponownie tylko dla dziennika zakupów) — współdzielony przez zakładkę Sklep i widok wydruku.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchShopReport } from '../../../services/groupGamificationReport.api.js';

const INITIAL_STATE = { report: null, isLoading: false, error: '', httpStatus: 0 };

/**
 * @param {string | undefined} groupId
 * @param {{ enabled: boolean, detail: boolean }} options `enabled` flips true once the main report has loaded
 */
export default function useGroupShopReport(groupId, { enabled, detail }) {
  const [state, setState] = useState(INITIAL_STATE);
  const requestIdRef = useRef(0);
  const reportRef = useRef(null);
  reportRef.current = state.report;

  const load = useCallback(async () => {
    if (!groupId) {
      return;
    }
    requestIdRef.current += 1;
    const requestId = requestIdRef.current;
    setState((previous) => ({ ...previous, isLoading: true, error: '' }));

    const result = await fetchShopReport(groupId, { detail });
    if (requestId !== requestIdRef.current) {
      return;
    }
    if (!result.ok) {
      setState((previous) => ({ ...previous, isLoading: false, error: result.error ?? '', httpStatus: result.status }));
      return;
    }
    setState({ report: result.report, isLoading: false, error: '', httpStatus: result.status });
  }, [groupId, detail]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const hasRequiredData = reportRef.current && (!detail || reportRef.current.purchases);
    if (hasRequiredData) {
      return;
    }
    load();
  }, [enabled, detail, load]);

  return { ...state, load };
}
