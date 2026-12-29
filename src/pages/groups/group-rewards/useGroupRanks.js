/**
 * @file useGroupRanks.js
 * @description Niestandardowy hook React enkapsulujący logikę dla useGroupRanks.
 */

// === IMPORTY I ZALEŻNOŚCI HOOKA ===
import { useCallback, useEffect, useState } from 'react';
import { formatStudentDisplayName } from '../../../utils/members/studentDisplayName.js';
import { useParams } from 'react-router-dom';
import { notifyGroupContentChanged } from '../../../utils/groupContentInvalidation.js';
import { fetchGroupRanks, createRank, updateRank, deleteRank } from '../../../services/ranks.api.js';
import { fetchGroupStudents, bulkUpdateStudents } from '../../../services/students.api.js';
import { normalizeShopItemId } from '../../../utils/ranks/rankShopItemUnlock.js';
import { DEFAULT_RANK_DISCOUNT } from '../../../utils/ranks/rankDiscount.js';
import { DEFAULT_RANK_EMOJI, normalizeRankBadgeIcon } from '../../../utils/ranks/rankBadgeIcon.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';

const NOGROUPID__TEXTLABEL = {
  polish: 'Brak ID grupy',
  english: 'Group ID missing'
};

const LOADERROR__TEXTLABEL = {
  polish: 'Nie udało się pobrać rang',
  english: 'Failed to fetch ranks'
};

const RANKNOTEXIST__TEXTLABEL = {
  polish: 'Ranga nie istnieje',
  english: 'Rank does not exist'
};

/**
 * @typedef {Object} RankData
 * @property {string} id - Unique rank ID (as string for UI)
 * @property {number} dbId - Database ID
 * @property {number} position
 * @property {string} name
 * @property {string} icon
 * @property {string} iconFile - Icon display name
 * @property {number} costAmount - Required points
 * @property {string} costEmoji
 * @property {string} storyDescription
 * @property {string} didacticDescription
 * @property {string[]} shopItems
 * @property {number} storeDiscount
 * @property {number} discount
 */

/**
 * Maps backend rank to frontend format.
 * @param {object} rank
 * @param {number} index
 * @returns {RankData}
 */

// === DEFINICJA HOOKA I ZARZĄDZANIE STANEM ===
function mapRankDiscount(rank) {
  if (rank.globalDiscountType === 'percent') {
    return Number(rank.globalDiscountValue ?? 0);
  }
  if (rank.globalDiscountType === 'fixed') {
    return Number(rank.globalDiscountValue ?? 0);
  }
  return Number(rank.discount ?? 0);
}

function mapRank(rank, index) {
  const icon = normalizeRankBadgeIcon(rank.icon, DEFAULT_RANK_EMOJI);
  return {
    id: `rank-${rank.id}`,
    dbId: rank.id,
    position: index + 1,
    name: rank.name || 'Nieznana ranga',
    icon,
    iconFile: icon,
    costAmount: rank.requiredPoints || 0,
    storyDescription: rank.storyDescription || '',
    didacticDescription: rank.educationalDescription || '',
    shopItems: (rank.uniqueStoreItems || []).map(normalizeShopItemId),
    storeDiscount: rank.globalDiscountValue ?? rank.storeDiscount ?? 0,
    discount: mapRankDiscount(rank),
  };
}

/**
 * Hook for managing group ranks with real API.
 */
export function useGroupRanks() {
  const { groupId } = useParams();
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const [ranks, setRanks] = useState([]);
  const [students, setStudents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    if (!groupId) {
      setError(NOGROUPID__TEXTLABEL[LANGUAGE]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const [ranksData, studentsData] = await Promise.all([
        fetchGroupRanks(groupId),
        fetchGroupStudents(groupId),
      ]);

      setRanks(ranksData.map(mapRank));
      setStudents(studentsData.map((s) => ({
        id: `student-${s.accountId}`,
        accountId: s.accountId,
        enrollmentId: s.enrollmentId,
        name: formatStudentDisplayName(s),
        rankId: s.rankId ? `rank-${s.rankId}` : null,
        dbRankId: s.rankId,
      })));
    } catch (err) {
      console.error('Failed to load ranks:', err);
      setError(LOADERROR__TEXTLABEL[LANGUAGE]);
    } finally {
      setIsLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = useCallback(async (values) => {
    if (!groupId) return { ok: false, error: NOGROUPID__TEXTLABEL[LANGUAGE] };

    const icon = normalizeRankBadgeIcon(values.icon ?? values.iconFile, DEFAULT_RANK_EMOJI);
    const result = await createRank(groupId, {
      name: values.name,
      icon,
      requiredPoints: values.costAmount || 0,
      storyDescription: values.storyDescription ?? '',
      educationalDescription: values.didacticDescription ?? '',
      discount: values.discount ?? DEFAULT_RANK_DISCOUNT,
      uniqueStoreItems: (values.shopItems || []).map(normalizeShopItemId),
    });

    if (result.ok && result.rank) {
      await loadData();
      notifyGroupContentChanged(groupId, 'ranks');
      return result;
    }

    return result;
  }, [groupId, loadData]);

  const handleUpdate = useCallback(async (rankId, values) => {
    if (!groupId) return { ok: false, error: NOGROUPID__TEXTLABEL[LANGUAGE] };

    const rank = ranks.find((r) => r.id === rankId);
    if (!rank) return { ok: false, error: RANKNOTEXIST__TEXTLABEL[LANGUAGE] };

    const icon = normalizeRankBadgeIcon(values.icon ?? values.iconFile, DEFAULT_RANK_EMOJI);
    const payload = {
      name: values.name ?? rank.name,
      icon: values.icon != null ? icon : rank.icon,
      requiredPoints: values.costAmount ?? rank.costAmount,
      storyDescription: values.storyDescription ?? rank.storyDescription,
      educationalDescription: values.didacticDescription ?? rank.didacticDescription ?? '',
      discount: values.discount ?? rank.discount ?? 0,
      uniqueStoreItems: (values.shopItems ?? rank.shopItems ?? []).map(normalizeShopItemId),
    };
    const result = await updateRank(groupId, rank.dbId, payload);

    if (result.ok && result.rank) {
      setRanks((prev) => prev.map((r) =>
        r.id === rankId ? { ...r, ...mapRank(result.rank, r.position - 1) } : r
      ));
      notifyGroupContentChanged(groupId, 'ranks');
    }

    return result;
  }, [groupId, ranks]);

  const handleDelete = useCallback(async (rankId) => {
    if (!groupId) return { ok: false, error: NOGROUPID__TEXTLABEL[LANGUAGE] };

    const rank = ranks.find((r) => r.id === rankId);
    if (!rank) return { ok: false, error: RANKNOTEXIST__TEXTLABEL[LANGUAGE] };

    const result = await deleteRank(groupId, rank.dbId);

    if (result.ok) {
      setRanks((prev) => {
        const filtered = prev.filter((r) => r.id !== rankId);
        return filtered.map((r, i) => ({ ...r, position: i + 1 }));
      });
      setStudents((prev) => prev.map((s) =>
        s.rankId === rankId ? { ...s, rankId: null, dbRankId: null } : s
      ));
      notifyGroupContentChanged(groupId, 'ranks');
    }

    return result;
  }, [groupId, ranks]);

  const handleAssign = useCallback(async (rankId, selectedStudentIds) => {
    if (!groupId) return { ok: false, error: NOGROUPID__TEXTLABEL[LANGUAGE] };

    const rank = ranks.find((r) => r.id === rankId);
    if (!rank) return { ok: false, error: RANKNOTEXIST__TEXTLABEL[LANGUAGE] };

    const selectedSet = new Set(selectedStudentIds);
    const studentsToUpdate = students.reduce((updates, student) => {
      const hadThisRank = student.rankId === rankId;
      const shouldHaveRank = selectedSet.has(student.id);

      if (shouldHaveRank && !hadThisRank) {
        updates.push({ enrollmentId: student.enrollmentId, rankId: rank.dbId });
        return updates;
      }

      if (!shouldHaveRank && hadThisRank) {
        updates.push({ enrollmentId: student.enrollmentId, rankId: null });
      }

      return updates;
    }, []);

    if (studentsToUpdate.length === 0) {
      return { ok: true };
    }

    const result = await bulkUpdateStudents(groupId, studentsToUpdate);

    if (result.ok) {
      setStudents((prev) => prev.map((s) => {
        if (selectedSet.has(s.id)) {
          return { ...s, rankId, dbRankId: rank.dbId };
        }
        if (s.rankId === rankId) {
          return { ...s, rankId: null, dbRankId: null };
        }
        return s;
      }));
      notifyGroupContentChanged(groupId, 'ranks');
    }

    return result;
  }, [groupId, ranks, students]);

// === ZWRACANY STAN I INTERFEJS ===
  return {
    groupId,
    ranks,
    students,
    isLoading,
    error,
    refetch: loadData,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleAssign,
  };
}
