/**
 * @file pathRegistry.js
 * @description Definicje routingu i powiązań widoków dla modułu pathRegistry.
 */

// === IMPORTY I STAŁE MODUŁU ===
/**
 * Centralne budowanie ścieżek URL (wspólne dla Sidebara, linków i testów).
 * Pełne ścieżki absolutne w obrębie aplikacji (bez domeny — zgodnie z React Router).
 */

export function homePath() {
  return '/';
}

export function loginPath() {
  return '/login';
}

/** Strona powitalna dla niezalogowanych użytkowników. */
export function welcomePath() {
  return '/welcome';
}

/** Strona informacyjna o przerwie technicznej. */
export function maintenancePath() {
  return '/maintenance';
}

/** Magic link landing route (`?token=` from email). */
export function loginMagicPath() {
  return '/login/magic';
}

/** @deprecated All auth wizard steps live on `/login` (in-page state). */
export function loginInstitutionPath() {
  return loginPath();
}

/** @deprecated All auth wizard steps live on `/login` (in-page state). */
export function registerPath() {
  return loginPath();
}

/** @deprecated All auth wizard steps live on `/login` (in-page state). */
export function registerEulaPath() {
  return loginPath();
}

export function groupsListPath() {
  return '/groups';
}

/** Korzeń grupy — `/groups/:groupId`. */
export function groupRootPath(groupId) {
  return `/groups/${groupId}`;
}

/** Dołączanie do grupy z kodu QR — `/join/:token` (poza `/groups`). */
export function joinByQrPath(token) {
  return `/join/${encodeURIComponent(token)}`;
}

/** Czy ścieżka to ekran dołączania do grupy (wpisanie kodu) — bez podstron. */
export function isGroupJoinPath(pathname) {
  return /^\/groups\/[^/]+\/?$/.test(pathname);
}

/** Strona główna grupy — `/groups/:groupId/home`. */
export function groupMainPath(groupId) {
  return `/groups/${groupId}/home`;
}

/** Statystyki grupy (członkowie grupy) — `/groups/:groupId/statistics`. */
export function groupStatisticsPath(groupId) {
  return `/groups/${groupId}/statistics`;
}

/** Wirtualna perspektywa grupy dla administratora/nadzorcy — `/groups/:groupId/admin/home`. */
export function groupAdminPerspectivePath(groupId) {
  return `/groups/${groupId}/admin/home`;
}

/** Profil innego użytkownika — `/groups/:groupId/student-profile/:studentId`. */
export function groupStudentProfilePath(groupId, studentId) {
  if (typeof window !== 'undefined' && window.location?.pathname?.includes(`/groups/${groupId}/admin`)) {
    return `/groups/${groupId}/admin/student-profile/${studentId}`;
  }
  return `/groups/${groupId}/student-profile/${studentId}`;
}

export function groupStudentProfileBadgesPath(groupId, studentId) {
  if (typeof window !== 'undefined' && window.location?.pathname?.includes(`/groups/${groupId}/admin`)) {
    return `/groups/${groupId}/admin/student-profile/${studentId}`;
  }
  return `/groups/${groupId}/student-profile/${studentId}`;
}

export function groupStudentProfileEqPath(groupId, studentId) {
  if (typeof window !== 'undefined' && window.location?.pathname?.includes(`/groups/${groupId}/admin`)) {
    return `/groups/${groupId}/admin/student-profile/${studentId}/eq`;
  }
  return `/groups/${groupId}/student-profile/${studentId}/eq`;
}

export function groupStudentProfilePurchasesPath(groupId, studentId) {
  if (typeof window !== 'undefined' && window.location?.pathname?.includes(`/groups/${groupId}/admin`)) {
    return `/groups/${groupId}/admin/student-profile/${studentId}/purchases`;
  }
  return `/groups/${groupId}/student-profile/${studentId}/purchases`;
}

export function groupStudentProfileHistoryPath(groupId, studentId) {
  if (typeof window !== 'undefined' && window.location?.pathname?.includes(`/groups/${groupId}/admin`)) {
    return `/groups/${groupId}/admin/student-profile/${studentId}/history`;
  }
  return `/groups/${groupId}/student-profile/${studentId}/history`;
}

/** Wpisy studenta — `/groups/:groupId/posts`. */
export function groupStudentPostsPath(groupId) {
  return `/groups/${groupId}/posts`;
}

/** Uczestnicy studenta — `/groups/:groupId/users`. */
export function groupStudentUsersPath(groupId) {
  return `/groups/${groupId}/users`;
}

/** Lista aktywności studenta — `/groups/:groupId/activity-list` (`/activities` zajęte). */
export function groupStudentActivityListPath(groupId) {
  return `/groups/${groupId}/activity-list`;
}

/** Rangi studenta — `/groups/:groupId/ranks`. */
export function groupStudentRanksPath(groupId) {
  return `/groups/${groupId}/ranks`;
}

/** Odznaki studenta — `/groups/:groupId/badges`. */
export function groupStudentBadgesPath(groupId) {
  return `/groups/${groupId}/badges`;
}

/** Profil studenta — `/groups/:groupId/profile`. */
export function groupProfilePath(groupId) {

return `/groups/${groupId}/profile`;
}

/** Dziennik aktywności profilu — `/groups/:groupId/profile/activity`. */
export function groupProfileActivityPath(groupId) {
  return `/groups/${groupId}/profile/activity`;
}

/** Ekwipunek — `/groups/:groupId/profile/eq`. */
export function groupProfileEqPath(groupId) {
  return `/groups/${groupId}/profile/eq`;
}

/** Historia zakupów profilu — `/groups/:groupId/profile/purchases`. */
export function groupProfilePurchasesPath(groupId) {
  return `/groups/${groupId}/profile/purchases`;
}

/** Historia aktywności użytkownika — `/groups/:groupId/profile/history`. */
export function groupProfileHistoryPath(groupId) {
  return `/groups/${groupId}/profile/history`;
}

/** Użytkownicy grupy — `/groups/:groupId/members`. */
export function groupMembersPath(groupId) {
  return `/groups/${groupId}/members`;
}

/** Log aktywności użytkowników — `/groups/:groupId/members/log`. */
export function groupMembersLogPath(groupId) {
  return `/groups/${groupId}/members/log`;
}

/** Kody dostępu — `/groups/:groupId/members/codes`. */
export function groupMembersCodesPath(groupId) {
  return `/groups/${groupId}/members/codes`;
}

/** Aktywności / Etapy — `/groups/:groupId/activities`. */
export function groupActivitiesPath(groupId) {
  return `/groups/${groupId}/activities`;
}

/** Raporty aktywności — `/groups/:groupId/activities/tools`. */
export function groupActivitiesToolsPath(groupId) {
  return `/groups/${groupId}/activities/tools`;
}

/** Raport całej grupy (gamifikacja) — `/groups/:groupId/activities/tools/report`. */
export function groupReportPath(groupId) {
  return `/groups/${groupId}/activities/tools/report`;
}

/** Raport całej grupy w perspektywie administratora — `/groups/:groupId/admin/activities/tools/report`. */
export function groupAdminReportPath(groupId) {
  return `/groups/${groupId}/admin/activities/tools/report`;
}

/** Wpisy prowadzącego — `/groups/:groupId/activities/posts`. */
export function groupPostsPath(groupId) {
  return `/groups/${groupId}/activities/posts`;
}

/** Systemy nagród / Odznaki (index) — `/groups/:groupId/rewards`. */
export function groupRewardsPath(groupId) {
  return `/groups/${groupId}/rewards`;
}

/** Rangi — `/groups/:groupId/rewards/ranks`. */

// === GŁÓWNA LOGIKA NARZĘDZIOWA I EKSPORTY ===
export function groupRewardsRanksPath(groupId) {
  return `/groups/${groupId}/rewards/ranks`;
}

/** Przedmioty sklepowe — `/groups/:groupId/rewards/shop-items`. */
export function groupShopItemsPath(groupId) {
  return `/groups/${groupId}/rewards/shop-items`;
}

/** Ustawienia grupy / Kreator — `/groups/:groupId/group-settings`. */
export function groupSettingsPath(groupId) {
  return `/groups/${groupId}/group-settings`;
}

/** Waluta — `/groups/:groupId/group-settings/currency`. */
export function groupSettingsCurrencyPath(groupId) {
  return `/groups/${groupId}/group-settings/currency`;
}

/** System żyć — `/groups/:groupId/group-settings/lives`. */
export function groupSettingsHealthPath(groupId) {
  return `/groups/${groupId}/group-settings/lives`;
}

/** Sklep — `/groups/:groupId/shop`. */
export function groupShopPath(groupId) {
  return `/groups/${groupId}/shop`;
}

/** Dodaj produkt (lecturer) — `/groups/:groupId/shop/add`. */
export function groupShopAddPath(groupId) {
  return `/groups/${groupId}/shop/add`;
}

/** Ranking — `/groups/:groupId/ranking`. */
export function groupRankingPath(groupId) {
  return `/groups/${groupId}/ranking`;
}

/** Historia rankingów — `/groups/:groupId/ranking/history`. */
export function groupRankingHistoryPath(groupId) {
  return `/groups/${groupId}/ranking/history`;
}

/** Ranking grupy — `/groups/:groupId/ranking/group`. */
export function groupRankingGroupPath(groupId) {
  return `/groups/${groupId}/ranking/group`;
}

/** Ranking aktywności — `/groups/:groupId/ranking/activities`. */
export function groupRankingActivitiesPath(groupId) {
  return `/groups/${groupId}/ranking/activities`;
}

export function appSettingsPath() {
  return '/settings';
}

export function appHelpPath() {
  return '/help';
}

/** Strona główna administratora (zarządzanie organizacją) — `/my-organization`. */
export function adminHomePath() {
  return '/my-organization';
}

/** Zarządzanie użytkownikami — `/users`. */
export function userManagementPath() {
  return '/users';
}

/** @deprecated Zastąpione przez {@link groupsListPath}. */
export function courseManagementPath() {
  return '/groups';
}

/** Zarządzanie przestrzenią dyskową — `/disk-space`. */
export function diskSpacePath() {
  return '/disk-space';
}

export function statisticsPath() {
  return '/statistics';
}

export function organizationsPath() {
  return '/organizations';
}

/** Logi produkcyjne i systemowe — `/logs`. */
export function superadminLogsPath() {
  return '/logs';
}

/** Kopia zapasowa bazy danych — `/backups`. */
export function adminBackupPath() {
  return '/backups';
}

/** Zarządzanie patch notesami i dokumentami — `/documents`. */
export function documentsPath() {
  return '/documents';
}

/** Komunikaty i stan przerwy technicznej — `/broadcasts`. */
export function broadcastsPath() {
  return '/broadcasts';
}

/** Najczęściej zadawane pytania — `/faq`. */
export function faqPath() {
  return '/faq';
}

/** Informacje o aktualizacjach — `/patch-notes`. */
export function patchNotesPath() {
  return '/patch-notes';
}

/** Galeria szablonów — `/templates`. */
export function templatesPath() {
  return '/templates';
}

/** Moje szablony — `/templates/my`. */
export function templatesMyPath() {
  return '/templates/my';
}

/** @deprecated Galeria przeniesiona na {@link templatesPath}. */
export function templatesGalleryPath() {
  return templatesPath();
}

/** Developer tools page (/dev/tools). */
export function devToolsPath() {
  return '/dev/tools';
}

/** Developer-only API test workspace (Login shell). */
export function devApiTestPath() {
  return '/dev/api-test';
}

/** @deprecated Use {@link devApiTestPath}. Kept for older links. */
export function apiTestPath() {
  return devApiTestPath();
}

/** @deprecated Use groupMainPath instead */
export function groupActivityPath(groupId) {
  return `/groups/${groupId}/activity`;
}

/** @deprecated Use groupStudentRanksPath */
export function groupRanksPath(groupId) {
  return `/groups/${groupId}/ranks`;
}

/** @deprecated Use groupSettingsPath instead */
export function groupControlPath(groupId) {
  return `/groups/${groupId}/control`;
}

/** @deprecated */
export function groupControlUsersPath(groupId) {
  return `/groups/${groupId}/control/users`;
}

/** @deprecated */
export function groupControlActivityPath(groupId) {
  return `/groups/${groupId}/control/activity`;
}

/** @deprecated */
export function groupControlPostsPath(groupId) {
  return `/groups/${groupId}/control/posts`;
}

/** @deprecated */
export function groupControlRanksPath(groupId) {
  return `/groups/${groupId}/control/ranks`;
}

/** @deprecated */
export function groupControlShopItemsPath(groupId) {
  return `/groups/${groupId}/control/shopitems`;
}

/** @deprecated */
export function groupControlCurrencyPath(groupId) {
  return `/groups/${groupId}/control/currency`;
}

/** @deprecated */
export function groupControlHealthPath(groupId) {
  return `/groups/${groupId}/control/health`;
}
