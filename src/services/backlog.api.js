/**
 * @file backlog.api.js
 * @description Moduł komunikacji z API backendu realizujący operacje dla backlog.
 */

// === IMPORTY I KONFIGURACJA KLIENTA API ===
import { getJson, patchJson, deleteJson } from './api-client.js';
import { extractApiError } from './apiErrors.js';

/**
 * @typedef {Object} BacklogItem
 * @property {number} id
 * @property {string} type
 * @property {string} date
 * @property {string | null} value
 * @property {number} accountId
 * @property {boolean} isRead
 * @property {string | null} [studentNickname]
 * @property {string | null} [studentName]
 * @property {string | null} [studentSurname]
 */

/**
 * @param {unknown} value
 * @returns {string | null}
 */
function readOptionalString(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * @param {unknown} raw
 * @returns {BacklogItem | null}
 */
function mapBacklogItem(raw) {
  const row = /** @type {Record<string, unknown>} */ (raw ?? {});
  const id = Number(row.id);
  if (!Number.isFinite(id)) {
    return null;
  }

  return {
    id,
    type: typeof row.type === 'string' ? row.type : 'UNKNOWN',
    date: typeof row.date === 'string' ? row.date : new Date().toISOString(),
    value: typeof row.value === 'string' ? row.value : null,
    accountId: Number(row.accountId ?? 0),
    isRead: row.isRead === true,
    studentNickname: readOptionalString(row.studentNickname),
    studentName: readOptionalString(row.studentName),
    studentSurname: readOptionalString(row.studentSurname),
  };
}

/**
 * Pobiera paginowaną, chronologiczną historię zdarzeń pojedynczego studenta.
 * Gdy `studentAccountId` jest podane, korzysta z endpointu prowadzącego; w przeciwnym razie pobiera historię zalogowanego studenta.
 *
 * @param {string | number} groupId
 * @param {{ studentAccountId?: number | string | null, page?: number, limit?: number, category?: string }} [options]
 */
export async function fetchStudentHistory(
  groupId,
  { studentAccountId = null, page = 1, limit = 15, category = 'all' } = {},
) {
  const qs = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    category: String(category || 'all'),
  }).toString();

  const path = studentAccountId != null && String(studentAccountId).trim() !== ''
    ? `/groups/${encodeURIComponent(String(groupId))}/backlog/students/${encodeURIComponent(String(studentAccountId))}/history?${qs}`
    : `/groups/${encodeURIComponent(String(groupId))}/backlog/me/history?${qs}`;

  const result = await getJson(path, { includeBrowserId: true });
  if (!result.ok || !result.data || typeof result.data !== 'object') {
    return {
      ok: false,
      items: [],
      total: 0,
      page: 1,
      limit,
      totalPages: 1,
      category,
      error: extractApiError(result.data) || 'Nie udało się pobrać historii użytkownika.',
    };
  }

  const payload = /** @type {Record<string, unknown>} */ (result.data);
  const items = Array.isArray(payload.items)
    ? payload.items.map(mapBacklogItem).filter((item) => item !== null)
    : [];

  return {
    ok: true,
    items,
    total: Number(payload.total ?? items.length),
    page: Number(payload.page ?? page),
    limit: Number(payload.limit ?? limit),
    totalPages: Math.max(1, Number(payload.totalPages ?? 1)),
    category: typeof payload.category === 'string' ? payload.category : category,
  };
}

/**
 * @param {string | number} groupId
 * @param {{ take?: number, skip?: number, studentView?: boolean }} [options]
 */
export async function fetchGroupBacklog(groupId, { take = 50, skip = 0, studentView = false } = {}) {
  const path = studentView
    ? `/groups/${groupId}/backlog/me?take=${take}&skip=${skip}`
    : `/groups/${groupId}/backlog?take=${take}&skip=${skip}`;

const result = await getJson(path, { includeBrowserId: true });
  if (!result.ok) {
    return { ok: false, items: [], error: extractApiError(result.data) };
  }

  const items = Array.isArray(result.data)
    ? result.data.map(mapBacklogItem).filter((item) => item !== null)
    : [];

  return { ok: true, items };
}

/**
 * @param {string | number} groupId
 */
export async function fetchGroupBacklogUnreadCount(groupId) {
  const result = await getJson(`/groups/${groupId}/backlog/unread-count`, { includeBrowserId: true });
  if (!result.ok) {
    return { ok: false, count: 0, error: extractApiError(result.data) };
  }

  const count = typeof result.data === 'object' && result.data !== null
    ? Number(/** @type {{ count?: number }} */ (result.data).count ?? 0)
    : 0;

  return { ok: true, count: Number.isFinite(count) ? count : 0 };
}

/**
 * @param {string | number} groupId
 */
export async function fetchGroupBacklogTotalCount(groupId) {
  const result = await getJson(`/groups/${groupId}/backlog/count`, { includeBrowserId: true });
  if (!result.ok) {
    return { ok: false, count: 0, error: extractApiError(result.data) };
  }

  const count = typeof result.data === 'object' && result.data !== null
    ? Number(/** @type {{ count?: number }} */ (result.data).count ?? 0)

: 0;

  return { ok: true, count: Number.isFinite(count) ? count : 0 };
}

/**
 * @param {string | number} groupId
 */
export async function markAllGroupBacklogRead(groupId) {
  const result = await patchJson(`/groups/${groupId}/backlog/read-all`, {}, { includeBrowserId: true });
  if (!result.ok) {
    return { ok: false, error: extractApiError(result.data) };
  }
  return { ok: true };
}

/**
 * @param {string | number} groupId
 * @param {string | number} backlogId
 */
export async function markGroupBacklogItemRead(groupId, backlogId) {
  const result = await patchJson(`/groups/${groupId}/backlog/${backlogId}/read`, {}, { includeBrowserId: true });
  if (!result.ok) {
    return { ok: false, error: extractApiError(result.data) };
  }
  return { ok: true };
}

/**
 * @param {string | number} groupId
 * @param {{ excludeItemUses?: boolean }} [options]
 */
export async function clearGroupBacklog(groupId, { excludeItemUses = false } = {}) {
  const query = excludeItemUses ? '?excludeItemUses=true' : '';
  const result = await deleteJson(`/groups/${groupId}/backlog/clear${query}`, { includeBrowserId: true });
  if (!result.ok) {
    return { ok: false, error: extractApiError(result.data), deleted: 0 };
  }

  const deleted = typeof result.data === 'object' && result.data !== null
    ? Number(/** @type {{ deleted?: number }} */ (result.data).deleted ?? 0)
    : 0;

  return { ok: true, deleted: Number.isFinite(deleted) ? deleted : 0 };
}
