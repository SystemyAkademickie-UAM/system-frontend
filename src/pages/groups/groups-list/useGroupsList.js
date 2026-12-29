/**
 * @file useGroupsList.js
 * @description Niestandardowy hook React enkapsulujący logikę listy grup (w tym ukrywania grup).
 */

// === IMPORTY I ZALEŻNOŚCI HOOKA ===
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchGroupsCatalog, filterGroups, setGroupHidden } from '../../../services/groups.api.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';

const LOAD_ERROR__TEXTLABEL = {
  polish: 'Nie udało się pobrać listy grup.',
  english: 'Failed to load groups list.',
};
const HIDE_ERROR__TEXTLABEL = {
  polish: 'Nie udało się zaktualizować widoczności grupy.',
  english: 'Failed to update group visibility.',
};

// === DEFINICJA HOOKA I ZARZĄDZANIE STANEM ===
export function useGroupsList() {
  const [myGroups, setMyGroups] = useState([]);
  const [otherGroups, setOtherGroups] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [pendingHiddenIds, setPendingHiddenIds] = useState(() => new Set());
  const pendingHiddenIdsRef = useRef(new Set());

  const loadGroups = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await fetchGroupsCatalog();
      setMyGroups(data.myGroups);
      setOtherGroups(data.otherGroups);
    } catch (error) {
      const language = READLANGUAGECOOKIE();
      setErrorMessage(error instanceof Error ? error.message : LOAD_ERROR__TEXTLABEL[language]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const toggleGroupHidden = useCallback(async (group) => {
    const groupId = String(group.id);
    if (pendingHiddenIdsRef.current.has(groupId)) {
      return;
    }
    const nextHidden = !group.isHidden;
    setErrorMessage('');
    pendingHiddenIdsRef.current.add(groupId);
    setPendingHiddenIds(new Set(pendingHiddenIdsRef.current));
    try {
      const result = await setGroupHidden(groupId, nextHidden);
      if (!result.ok) {
        const language = READLANGUAGECOOKIE();
        setErrorMessage(result.error || HIDE_ERROR__TEXTLABEL[language]);
        return;
      }
      setMyGroups((prev) =>
        prev.map((item) => (String(item.id) === groupId ? { ...item, isHidden: Boolean(result.isHidden) } : item)),
      );
    } catch {
      const language = READLANGUAGECOOKIE();
      setErrorMessage(HIDE_ERROR__TEXTLABEL[language]);
    } finally {
      pendingHiddenIdsRef.current.delete(groupId);
      setPendingHiddenIds(new Set(pendingHiddenIdsRef.current));
    }
  }, []);

  const filteredMyGroups = useMemo(
    () => filterGroups(myGroups, searchQuery),
    [myGroups, searchQuery],
  );

  const visibleMyGroups = useMemo(
    () => filteredMyGroups.filter((group) => !group.isHidden),
    [filteredMyGroups],
  );

  const hiddenGroups = useMemo(
    () => filteredMyGroups.filter((group) => Boolean(group.isHidden)),
    [filteredMyGroups],
  );

  const visibleOtherGroups = useMemo(
    () => filterGroups(otherGroups, searchQuery),
    [otherGroups, searchQuery],
  );

  const totalHiddenCount = useMemo(
    () => myGroups.filter((group) => Boolean(group.isHidden)).length,
    [myGroups],
  );

  // === ZWRACANY STAN I INTERFEJS ===
  return {
    myGroups: visibleMyGroups,
    hiddenGroups,
    otherGroups: visibleOtherGroups,
    totalHiddenCount,
    searchQuery,
    setSearchQuery,
    isLoading,
    errorMessage,
    pendingHiddenIds,
    toggleGroupHidden,
    totalCount: myGroups.length + otherGroups.length,
    refetch: loadGroups,
  };
}
