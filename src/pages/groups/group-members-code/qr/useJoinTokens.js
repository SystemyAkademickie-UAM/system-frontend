/**
 * @file useJoinTokens.js
 * @description Hook stanu tokenów QR grupy: lista, błąd ładowania, odświeżanie, unieważnianie, licznik aktywnych i limit, nazwa grupy do widoku QR.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useCallback, useEffect, useState } from 'react';

import {
  JOIN_TOKEN_MAX_ACTIVE_PER_GROUP,
  JOIN_TOKEN_STATUS,
} from '../../../../constants/joinToken.constants.js';
import { fetchGroupById } from '../../../../services/groups.api.js';
import { listJoinTokens, revokeJoinToken } from '../../../../services/groupJoinTokens.api.js';
import { READLANGUAGECOOKIE } from '../../../../utils/LANGUAGECOOKIE.js';
import { resolveTokenStatus } from './joinTokenDisplay.js';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const LOADERROR__TEXTLABEL = { polish: 'Nie udało się pobrać kodów QR.', english: 'Failed to load QR codes.' };
const REVOKEFAILED__TEXTLABEL = { polish: 'Nie udało się unieważnić kodu QR.', english: 'Failed to revoke the QR code.' };

// === HOOK ===
/**
 * @param {string | number} groupId
 * @returns {{
 *   tokens: Object[],
 *   isLoading: boolean,
 *   loadError: string,
 *   groupName: string,
 *   activeCount: number,
 *   isLimitReached: boolean,
 *   reload: () => Promise<void>,
 *   revoke: (token: { id: number }) => Promise<{ ok: boolean, error?: string }>,
 * }}
 */
export default function useJoinTokens(groupId) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);

  const [tokens, setTokens] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [groupName, setGroupName] = useState('');

  const activeCount = tokens.filter((token) => resolveTokenStatus(token) === JOIN_TOKEN_STATUS.active).length;
  const isLimitReached = activeCount >= JOIN_TOKEN_MAX_ACTIVE_PER_GROUP;

  const reload = useCallback(async () => {
    const result = await listJoinTokens(groupId);
    setIsLoading(false);
    if (!result.ok) {
      setLoadError(result.error || LOADERROR__TEXTLABEL[LANGUAGE]);
      return;
    }
    setLoadError('');
    setTokens(result.tokens);
  }, [groupId, LANGUAGE]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    let cancelled = false;
    fetchGroupById(String(groupId)).then((group) => {
      if (!cancelled && group) {
        setGroupName(group.storyName);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [groupId]);

  const revoke = useCallback(async (token) => {
    const result = await revokeJoinToken(groupId, token.id);
    if (!result.ok) {
      return { ok: false, error: result.error || REVOKEFAILED__TEXTLABEL[LANGUAGE] };
    }
    await reload();
    return { ok: true };
  }, [groupId, reload, LANGUAGE]);

  return { tokens, isLoading, loadError, groupName, activeCount, isLimitReached, reload, revoke };
}
