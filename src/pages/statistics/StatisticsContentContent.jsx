import {useState, useEffect} from 'react';
import {getApiBaseUrl} from '../../constants/api.constants.js';
import {getOrCreateBrowserId} from '../../auth/browserIdStorage.js';
import {READLANGUAGECOOKIE} from '../../utils/LANGUAGECOOKIE.js';
import {Divider} from '../../components/ui/index.js';


const STATISTICSSECTION__TEXTLABEL = {
  polish: 'Statystyki',
  english: 'Statistics'
};

const STARTDATELABEL__TEXTLABEL = {
  polish: 'Data początkowa',
  english: 'Start date'
};

const DATEPICKERLABEL__TEXTLABEL = {
  polish: 'Data końcowa',
  english: 'End date'
};

const SYSTEMSECTION__TEXTLABEL = {
  polish: 'Stan systemu',
  english: 'System status'
};

const TOTALSHEADER__TEXTLABEL = {
  polish: 'Całkowicie',
  english: 'Totals'
};

const ACTIVEUSERSHEADER__TEXTLABEL = {
  polish: 'Aktywni użytkownicy',
  english: 'Active users'
};

const GAMIFICATIONHEADER__TEXTLABEL = {
  polish: 'Grywalizacja',
  english: 'Gamification'
};

const REQUESTSHEADER__TEXTLABEL = {
  polish: 'Żądania',
  english: 'Requests'
};

const RESPONSETIMESHEADER__TEXTLABEL = {
  polish: 'Czasy odpowiedzi',
  english: 'Response times'
};

const REQUIREMENTSHEADER__TEXTLABEL = {
  polish: 'Wskaźniki wdrożeniowe',
  english: 'Deployment requirements'
};

const STORAGEHEADER__TEXTLABEL = {
  polish: 'Miejsce na dysku i kopia zapasowa',
  english: 'Storage and backup'
};

const COVERAGEHEADER__TEXTLABEL = {
  polish: 'Zakres danych',
  english: 'Data coverage'
};

const TEACHERSHEADER__TEXTLABEL = {
  polish: 'Osoby prowadzące',
  english: 'Teachers'
};

const ORGANIZATIONSTABLEHEADER__TEXTLABEL = {
  polish: 'Organizacje',
  english: 'Organizations'
};

const TOPGROUPSHEADER__TEXTLABEL = {
  polish: 'Najbardziej aktywne grupy',
  english: 'Top groups'
};

const SYSTEMPROCESSHEADER__TEXTLABEL = {
  polish: 'System',
  english: 'System'
};

const SYSTEMDATABASEHEADER__TEXTLABEL = {
  polish: 'Baza danych',
  english: 'Database'
};

const SYSTEMBACKUPHEADER__TEXTLABEL = {
  polish: 'Kopia zapasowa i logi',
  english: 'Backup and logs'
};

const SYSTEMCOLLECTORHEADER__TEXTLABEL = {
  polish: 'Zebrane dane',
  english: 'Collector'
};

const ORGANIZATIONSTOTAL__TEXTLABEL = {
  polish: 'Organizacje',
  english: 'Organizations total'
};

const ORGANIZATIONSACTIVE__TEXTLABEL = {
  polish: 'Aktywne organizacje',
  english: 'Active organizations'
};

const USERSTOTAL__TEXTLABEL = {
  polish: 'Użytkownicy',
  english: 'Users total'
};

const REGISTRATIONSCOMPLETED__TEXTLABEL = {
  polish: 'Ukończone rejestracje',
  english: 'Registrations completed'
};

const ACCOUNTSSTUDENT__TEXTLABEL = {
  polish: 'Konta osób studiujących',
  english: 'Student accounts'
};

const ACCOUNTSLECTURER__TEXTLABEL = {
  polish: 'Konta osób prowadzących',
  english: 'Lecturer accounts'
};

const ACCOUNTSADMINISTRATOR__TEXTLABEL = {
  polish: 'Konta osób zarządzających',
  english: 'Administrator accounts'
};

const ACCOUNTSSUPER__TEXTLABEL = {
  polish: 'Konta osób nadzorujących',
  english: 'Supervisor accounts'
};

const GROUPSTOTAL__TEXTLABEL = {
  polish: 'Grupy',
  english: 'Groups total'
};

const GROUPSWITHSTUDENTS__TEXTLABEL = {
  polish: 'Grupy z osobami studiującymi',
  english: 'Groups with students'
};

const ENROLLMENTS__TEXTLABEL = {
  polish: 'Zapisy do grup',
  english: 'Group enrollments'
};

const ACTIVEUSERSASOF__TEXTLABEL = {
  polish: 'Stan na dzień',
  english: 'As of'
};

const DAU__TEXTLABEL = {
  polish: 'DAU',
  english: 'DAU'
};

const WAU__TEXTLABEL = {
  polish: 'WAU',
  english: 'WAU'
};

const MAU__TEXTLABEL = {
  polish: 'MAU',
  english: 'MAU'
};

const SIGNINSINRANGE__TEXTLABEL = {
  polish: 'Logowania',
  english: 'Sign ins'
};

const SIGNINSUNIQUEUSERS__TEXTLABEL = {
  polish: 'Unikalne osoby logujące się',
  english: 'Unique sign-in users'
};

const ACTIVITYUNIQUEACTIVEUSERS__TEXTLABEL = {
  polish: 'Unikalni aktywni użytkownicy',
  english: 'Unique active users'
};

const ACTIVITYREGISTRATIONS__TEXTLABEL = {
  polish: 'Rejestracje',
  english: 'Registrations'
};

const ACTIVITIESCOMPLETED__TEXTLABEL = {
  polish: 'Ukończone aktywności',
  english: 'Activities completed'
};

const BADGESEARNED__TEXTLABEL = {
  polish: 'Zdobyte odznaki',
  english: 'Badges earned'
};

const SHOPPURCHASES__TEXTLABEL = {
  polish: 'Zakupy w sklepie',
  english: 'Shop purchases'
};

const RANKUPS__TEXTLABEL = {
  polish: 'Awanse',
  english: 'Rank ups'
};

const REQUESTSTOTAL__TEXTLABEL = {
  polish: 'Łączna liczba żądań',
  english: 'Total requests'
};

const REQUESTSAVERAGERESPONSE__TEXTLABEL = {
  polish: 'Średni czas odpowiedzi (ms)',
  english: 'Average response (ms)'
};

const REQUESTSERRORS4__TEXTLABEL = {
  polish: 'Błędy 400',
  english: 'Errors 400'
};

const REQUESTSERRORS5__TEXTLABEL = {
  polish: 'Błędy 500',
  english: 'Errors 500'
};

const REQUESTSERRORRATEPERCENT__TEXTLABEL = {
  polish: 'Współczynnik błędów (%)',
  english: 'Error rate (%)'
};

const PERFORMANCEREQUESTS__TEXTLABEL = {
  polish: 'Żądania',
  english: 'Requests'
};

const PERFORMANCEAVERAGERESPONSE__TEXTLABEL = {
  polish: 'Średni czas odpowiedzi (ms)',
  english: 'Average response (ms)'
};

const PERFORMANCETARGETAVERAGERESPONSE__TEXTLABEL = {
  polish: 'Cel średniego czasu odpowiedzi (ms)',
  english: 'Target average response (ms)'
};

const PERFORMANCEP50MS__TEXTLABEL = {
  polish: 'Wydajność p50 (ms)',
  english: 'Performance p50 (ms)'
};

const PERFORMANCEP95MS__TEXTLABEL = {
  polish: 'Wydajność p95 (ms)',
  english: 'Performance p95 (ms)'
};

const PERFORMANCEP99MS__TEXTLABEL = {
  polish: 'Wydajność p99 (ms)',
  english: 'Performance p99 (ms)'
};

const PERFORMANCEMAXMS__TEXTLABEL = {
  polish: 'Maksymalny czas odpowiedzi (ms)',
  english: 'Max response time (ms)'
};

const PERFORMANCESHAREOVER2SPERCENT__TEXTLABEL = {
  polish: 'Udział odpowiedzi powyżej 2 sekund (%)',
  english: 'Percentage of responses taking over 2 seconds'
};

const PERFORMANCEPARALELREQUESTS__TEXTLABEL = {
  polish: 'Maksymalna liczba równoległych żądań',
  english: 'Maximal number of paralel requests'
};

const PERFORMANCEPARALELUSERS__TEXTLABEL = {
  polish: 'Maksymalna liczba unikalnych użytkowników',
  english: 'Maximal number of unique users'
};

const PERFORMANCEMET__TEXTLABEL = {
  polish: 'Cel wydajności osiągnięty',
  english: 'Performance target met'
};

const AVAILABILITYMET__TEXTLABEL = {
  polish: 'Dostępność osiągnięta',
  english: 'Availability met'
};

const UNIQUEUSERSTARGET__TEXTLABEL = {
  polish: 'Cel unikalnych użytkowników',
  english: 'Unique users target'
};

const UNIQUEUSERSACTUAL__TEXTLABEL = {
  polish: 'Unikalni użytkownicy',
  english: 'Unique users actual'
};

const UNIQUEUSERSMET__TEXTLABEL = {
  polish: 'Cel unikalnych użytkowników osiągnięty',
  english: 'Unique users met'
};

const UNIQUEUSERSFROMSIGNINLOG__TEXTLABEL = {
  polish: 'Unikalni użytkownicy z dziennika logowań',
  english: 'Unique users from sign in log'
};

const BYROLESTUDENT__TEXTLABEL = {
  polish: 'Osoby studiujące',
  english: 'Students'
};

const BYROLELECTURER__TEXTLABEL = {
  polish: 'Osoby prowadzące',
  english: 'Lecturers'
};

const BYROLEADMINISTRATOR__TEXTLABEL = {
  polish: 'Osoby zarządzające',
  english: 'Administrators'
};

const REQUIREMENTSDATABASEOK__TEXTLABEL = {
  polish: 'Baza danych aktywna',
  english: 'Database active'
};

const REQUIREMENTSDATABASELATENCY__TEXTLABEL = {
  polish: 'Opóźnienie bazy danych (ms)',
  english: 'Database latency (ms)'
};

const REQUIREMENTSPERFORMANCEMET__TEXTLABEL = {
  polish: 'Wydajność osiągnięta',
  english: 'Performance met'
};

const ADOPTIONMET__TEXTLABEL = {
  polish: 'Cel wdrożenia osiągnięty',
  english: 'Adoption target met'
};

const TEACHERSMEETINGTARGET__TEXTLABEL = {
  polish: 'Osoby prowadzące spełniające cel',
  english: 'Teachers meeting target'
};

const TEACHERSWITHANYGROUP__TEXTLABEL = {
  polish: 'Osoby prowadzące prowadzące grupę',
  english: 'Teachers with any group'
};

const QUALIFYINGGROUPS__TEXTLABEL = {
  polish: 'Grupy spełniające kryterium',
  english: 'Qualifying groups'
};

const DRIVEUSED__TEXTLABEL = {
  polish: 'Zajęte miejsce (bajty)',
  english: 'Drive capacity used (bytes)'
};

const SERVERCAPACITY__TEXTLABEL = {
  polish: 'Pojemność serwera (bajty)',
  english: 'Server capacity (bytes)'
};

const STORAGEUSAGE__TEXTLABEL = {
  polish: 'Zajęta przestrzeń (%)',
  english: 'Storage usage (%)'
};

const LASTBACKUPDATE__TEXTLABEL = {
  polish: 'Data sporządzenia ostatniej kopii zapasowej',
  english: 'Date of the last backup'
};

const LASTMANUALBACKUPDATE__TEXTLABEL = {
  polish: 'Data sporządzenia ostatniej kopii manualnej',
  english: 'Date of the last manual backup'
};

const MANUALBACKUPOVERDUE__TEXTLABEL = {
  polish: 'Kopia manualna przedawniona',
  english: 'Manual backup overdue'
};

const AUTOBACKUPSCOUNT__TEXTLABEL = {
  polish: 'Liczba kopii automatycznych',
  english: 'Number of automatic backups'
};

const REQUESTSTATSSINCE__TEXTLABEL = {
  polish: 'Statystyki żądań liczone od',
  english: 'Request stats since'
};

const USERACTIVITYSINCE__TEXTLABEL = {
  polish: 'Aktywność użytkowników liczona od',
  english: 'User activity since'
};

const SIGNINLOGSINCE__TEXTLABEL = {
  polish: 'Dziennik logowań liczony od',
  english: 'Sign-in log since'
};

const REQUIREMENTSGENERATEDAT__TEXTLABEL = {
  polish: 'Wygenerowano',
  english: 'Date of generation'
};

const TEACHERSTOTAL__TEXTLABEL = {
  polish: 'Łączna liczba (osoby prowadzące)',
  english: 'Total (lecturers)'
};

const TEACHERSLIMIT__TEXTLABEL = {
  polish: 'Limit (osoby prowadzące)',
  english: 'Limit (lecturers)'
};

const TEACHERSOFFSET__TEXTLABEL = {
  polish: 'Przesunięcie (osoby prowadzące)',
  english: 'Offset (lecturers)'
};

const ORGANIZATIONSTABLETOTAL__TEXTLABEL = {
  polish: 'Łączna liczba (organizacje)',
  english: 'Total (organizations)'
};

const ORGANIZATIONSTABLELIMIT__TEXTLABEL = {
  polish: 'Limit (organizacje)',
  english: 'Limit (organizations)'
};

const ORGANIZATIONSTABLEOFFSET__TEXTLABEL = {
  polish: 'Przesunięcie (organizacje)',
  english: 'Offset (organizations)'
};

const TOPGROUPSTOTAL__TEXTLABEL = {
  polish: 'Łączna liczba (najbardziej aktywne grupy)',
  english: 'Total (the most active groups)'
};

const TOPGROUPSLIMIT__TEXTLABEL = {
  polish: 'Limit (najbardziej aktywne grupy)',
  english: 'Top groups limit (the most active groups)'
};

const SYSTEMPROCESSSTARTEDAT__TEXTLABEL = {
  polish: 'Data uruchomienia',
  english: 'Date of the launch'
};

const SYSTEMPROCESSUPTIMESECONDS__TEXTLABEL = {
  polish: 'Czas działania (s)',
  english: 'Time since launch (s)'
};

const SYSTEMPROCESSNODEVERSION__TEXTLABEL = {
  polish: 'Wersja',
  english: 'Version'
};

const SYSTEMPROCESSENVIRONMENT__TEXTLABEL = {
  polish: 'Środowisko',
  english: 'Environment'
};

const SYSTEMDOMAINEXPECTEDHOST__TEXTLABEL = {
  polish: 'Domena oczekiwana',
  english: 'Expected host'
};

const SYSTEMDOMAINREQUESTHOST__TEXTLABEL = {
  polish: 'Żądana domena',
  english: 'Request host'
};

const SYSTEMDOMAINSERVEDFROMEXPECTEDDOMAIN__TEXTLABEL = {
  polish: 'Serwis na oczekiwanej domenie',
  english: 'Served from expected domain'
};

const SYSTEMDATABASEOK__TEXTLABEL = {
  polish: 'Baza danych aktywna',
  english: 'Database active'
};

const SYSTEMDATABASELATENCYMS__TEXTLABEL = {
  polish: 'Opóźnienie bazy (ms)',
  english: 'Database latency (ms)'
};

const SYSTEMDATABASESIZEBYTES__TEXTLABEL = {
  polish: 'Rozmiar bazy danych (bajty)',
  english: 'Database size (bytes)'
};

const SYSTEMDATABASESTARTEDAT__TEXTLABEL = {
  polish: 'Data uruchomienia bazy danych',
  english: 'Date of the database launch'
};

const SYSTEMDATABASEACTIVECONNECTIONS__TEXTLABEL = {
  polish: 'Aktywne połączenia',
  english: 'Active connections'
};

const SYSTEMDATABASEVERSION__TEXTLABEL = {
  polish: 'Wersja bazy danych',
  english: 'Database version'
};

const SYSTEMLASTBACKUPDATE__TEXTLABEL = {
  polish: 'Data sporządzenia ostatniej kopii zapasowej',
  english: 'Date of the last backup'
};

const SYSTEMLASTAUTOBACKUPAT__TEXTLABEL = {
  polish: 'Data sporządzenia ostatniej kopii automatycznej',
  english: 'Date of the last automatic backup'
};

const SYSTEMLASTMANUALBACKUPDATE__TEXTLABEL = {
  polish: 'Data sporządzenia ostatniej kopii ręcznej',
  english: 'Date of the last manual backup'
};

const SYSTEMMANUALBACKUPOVERDUE__TEXTLABEL = {
  polish: 'Kopia ręczna zaległa',
  english: 'Manual backup overdue'
};

const SYSTEMAUTOBACKUPSNUMBER__TEXTLABEL = {
  polish: 'Liczba kopii automatycznych',
  english: 'Number of automatic backups'
};

const SYSTEMTOTALSTORAGESIZE__TEXTLABEL = {
  polish: 'Rozmiar kopii zapasowych (bajty)',
  english: 'Total backup storage (bytes)'
};

const SYSTEMLOGSRETENTIONDAYS__TEXTLABEL = {
  polish: 'Przechowywanie logów (dni)',
  english: 'Logs retention (days)'
};

const SYSTEMLOGSDAYSAVAILABLE__TEXTLABEL = {
  polish: 'Dostępność logów',
  english: 'Logs availability'
};

const SYSTEMCOLLECTORENABLED__TEXTLABEL = {
  polish: 'Zbieranie danych włączone',
  english: 'Collecting of data enabled'
};

const SYSTEMCOLLECTORSINCE__TEXTLABEL = {
  polish: 'Dane są zbierane od',
  english: 'Data is being collected since'
};

const SYSTEMCOLLECTORLAST__TEXTLABEL = {
  polish: 'Data ostatniego zapisu danych',
  english: 'Date of the last data save'
};

const SYSTEMCOLLECTORLASTERROR__TEXTLABEL = {
  polish: 'Data ostatniego błędu zapisu danych',
  english: 'Date of the last data save error'
};

const SYSTEMCOLLECTORPENDING__TEXTLABEL = {
  polish: 'Oczekujące zapisy',
  english: 'Pending saves'
};

const YES__TEXTLABEL = {
  polish: 'Tak',
  english: 'Yes'
};

const NO__TEXTLABEL = {
  polish: 'Nie',
  english: 'No'
};

function preparedate(data) {
  if (data == null || data == '') {
    return '';
  }
  var date = new Date(data);
  var year = date.getFullYear();
  var month = date.getMonth() + 1;
  var day = date.getDate();
  var monthtext = '' + month;
  var daytext = '' + day;
  if (month < 10) {
    monthtext = '0' + month;
  }
  if (day < 10) {
    daytext = '0' + day;
  }
  return year + '-' + monthtext + '-' + daytext;

}

function preparetime(data) {
  if (data == null || data == '') {
    return '';
  }
  var date = new Date(data);
  var hours = date.getHours();
  var minutes = date.getMinutes();
  var hourstext = '' + hours;
  var minutestext = '' + minutes;
  if (hours < 10) {
    hourstext = '0' + hours;
  }
  if (minutes < 10) {
    minutestext = '0' + minutes;
  }
  return hourstext + ':' + minutestext;
}

function concatenateexpiration(data) {
  if (data == null || data == '') {
    return '- - -';
  }
  return preparedate(data) + ' ' + preparetime(data);
}

function preparevalue(data) {
  if (data == null) {
    return '- - -';
  }
  if (data == '') {
    return '- - -';
  }
  return '' + data;
}


function preparefromdate(datevalue, scopevalue) {
  if (datevalue == null || datevalue == '') {
    return '';
  }
  var daystosubtract = 0;
  if (scopevalue == 'day') {
    daystosubtract = 0;
  } else if (scopevalue == 'week') {
    daystosubtract = 6;
  } else if (scopevalue == 'month') {
    daystosubtract = 29;
  } else if (scopevalue == 'year') {
    daystosubtract = 364;
  }
  var startdate = new Date(datevalue + 'T00:00:00');
  startdate.setDate(startdate.getDate() - daystosubtract);
  return preparedate(startdate);
}



export default function StatisticsContentContent() {

  const [LANGUAGE] = useState(READLANGUAGECOOKIE);

  const [startdate, setSelectedstart] = useState(preparefromdate(preparedate(new Date()), 'month'));
  const [selecteddate, setSelecteddate] = useState(preparedate(new Date()));


  const [organizationsTotal, setOrganizationsTotal] = useState(0);
  const [organizationsActive, setOrganizationsActive] = useState(0);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersRegistrationCompleted, setUsersRegistrationCompleted] = useState(0);
  const [accountsStudent, setAccountsStudent] = useState(0);
  const [accountsLecturer, setAccountsLecturer] = useState(0);
  const [accountsAdministrator, setAccountsAdministrator] = useState(0);
  const [accountsSuper, setAccountsSuper] = useState(0);
  const [groupsTotal, setGroupsTotal] = useState(0);
  const [groupsWithStudents, setGroupsWithStudents] = useState(0);
  const [enrollments, setEnrollments] = useState(0);
  const [activeUsersAsOf, setActiveUsersAsOf] = useState('');
  const [dau, setDau] = useState(0);
  const [wau, setWau] = useState(0);
  const [mau, setMau] = useState(0);
  const [signInsInRange, setSignInsInRange] = useState(0);
  const [signInsUniqueUsersInRange, setSignInsUniqueUsersInRange] = useState(0);
  const [activityUniqueActiveUsers, setActivityUniqueActiveUsers] = useState(0);
  const [activityRegistrations, setActivityRegistrations] = useState(0);
  const [activitiesCompleted, setActivitiesCompleted] = useState(0);
  const [badgesEarned, setBadgesEarned] = useState(0);
  const [shopPurchases, setShopPurchases] = useState(0);
  const [rankUps, setRankUps] = useState(0);
  const [requestsTotal, setRequestsTotal] = useState(0);
  const [requestsAverageResponseMs, setRequestsAverageResponseMs] = useState(0);
  const [requestsErrors4xx, setRequestsErrors4xx] = useState(0);
  const [requestsErrors5xx, setRequestsErrors5xx] = useState(0);
  const [requestsErrorRatePercent, setRequestsErrorRatePercent] = useState(0);
  const [performanceRequests, setPerformanceRequests] = useState(0);
  const [performanceAverageResponseMs, setPerformanceAverageResponseMs] = useState(0);
  const [performanceTargetAverageResponseMs, setPerformanceTargetAverageResponseMs] = useState(0);
  const [performanceP50Ms, setPerformanceP50Ms] = useState(0);
  const [performanceP95Ms, setPerformanceP95Ms] = useState(0);
  const [performanceP99Ms, setPerformanceP99Ms] = useState(0);
  const [performanceMaxMs, setPerformanceMaxMs] = useState(0);
  const [performanceShareOver2sPercent, setPerformanceShareOver2sPercent] = useState(0);
  const [performancePeakInFlightRequests, setPerformancePeakInFlightRequests] = useState(0);
  const [performancePeakDistinctUsers, setPerformancePeakDistinctUsers] = useState(0);
  const [performanceMet, setPerformanceMet] = useState('');
  const [availabilityMet, setAvailabilityMet] = useState('');
  const [uniqueUsersTarget, setUniqueUsersTarget] = useState(0);
  const [uniqueUsersActual, setUniqueUsersActual] = useState(0);
  const [uniqueUsersMet, setUniqueUsersMet] = useState('');
  const [uniqueUsersFromSignInLog, setUniqueUsersFromSignInLog] = useState(0);
  const [byRoleStudent, setByRoleStudent] = useState(0);
  const [byRoleLecturer, setByRoleLecturer] = useState(0);
  const [byRoleAdministrator, setByRoleAdministrator] = useState(0);
  const [requirementsDatabaseOk, setRequirementsDatabaseOk] = useState('');
  const [requirementsDatabaseLatencyMs, setRequirementsDatabaseLatencyMs] = useState(0);
  const [requirementsPerformanceMet, setRequirementsPerformanceMet] = useState('');
  const [adoptionMet, setAdoptionMet] = useState('');
  const [teachersMeetingTarget, setTeachersMeetingTarget] = useState(0);
  const [teachersWithAnyGroup, setTeachersWithAnyGroup] = useState(0);
  const [qualifyingGroups, setQualifyingGroups] = useState(0);
  const [driveUsedBytes, setDriveUsedBytes] = useState(0);
  const [serverPoolBytes, setServerPoolBytes] = useState(0);
  const [storageUsagePercent, setStorageUsagePercent] = useState(0);
  const [lastBackupAt, setLastBackupAt] = useState('');
  const [lastManualBackupAt, setLastManualBackupAt] = useState('');
  const [isManualBackupOverdue, setIsManualBackupOverdue] = useState('');
  const [autoBackupsCount, setAutoBackupsCount] = useState(0);
  const [requestStatsSince, setRequestStatsSince] = useState('');
  const [userActivitySince, setUserActivitySince] = useState('');
  const [signInLogSince, setSignInLogSince] = useState('');
  const [requirementsGeneratedAt, setRequirementsGeneratedAt] = useState('');
  const [teachersTotal, setTeachersTotal] = useState(0);
  const [teachersLimit, setTeachersLimit] = useState(0);
  const [teachersOffset, setTeachersOffset] = useState(0);
  const [organizationsTableTotal, setOrganizationsTableTotal] = useState(0);
  const [organizationsTableLimit, setOrganizationsTableLimit] = useState(0);
  const [organizationsTableOffset, setOrganizationsTableOffset] = useState(0);
  const [topGroupsTotal, setTopGroupsTotal] = useState(0);
  const [topGroupsLimit, setTopGroupsLimit] = useState(0);
  const [systemProcessStartedAt, setSystemProcessStartedAt] = useState('');
  const [systemProcessUptimeSeconds, setSystemProcessUptimeSeconds] = useState(0);
  const [systemProcessNodeVersion, setSystemProcessNodeVersion] = useState('');
  const [systemProcessEnvironment, setSystemProcessEnvironment] = useState('');
  const [systemDomainExpectedHost, setSystemDomainExpectedHost] = useState('');
  const [systemDomainRequestHost, setSystemDomainRequestHost] = useState('');
  const [systemDomainServedFromExpectedDomain, setSystemDomainServedFromExpectedDomain] = useState('');
  const [systemDatabaseOk, setSystemDatabaseOk] = useState('');
  const [systemDatabaseLatencyMs, setSystemDatabaseLatencyMs] = useState(0);
  const [systemDatabaseSizeBytes, setSystemDatabaseSizeBytes] = useState(0);
  const [systemDatabaseStartedAt, setSystemDatabaseStartedAt] = useState('');
  const [systemDatabaseActiveConnections, setSystemDatabaseActiveConnections] = useState(0);
  const [systemDatabaseVersion, setSystemDatabaseVersion] = useState('');
  const [systemLastBackupAt, setSystemLastBackupAt] = useState('');
  const [systemLastAutoBackupAt, setSystemLastAutoBackupAt] = useState('');
  const [systemLastManualBackupAt, setSystemLastManualBackupAt] = useState('');
  const [systemIsManualBackupOverdue, setSystemIsManualBackupOverdue] = useState('');
  const [systemAutoBackupsCount, setSystemAutoBackupsCount] = useState(0);
  const [systemTotalStorageSizeBytes, setSystemTotalStorageSizeBytes] = useState(0);
  const [systemLogsRetentionDays, setSystemLogsRetentionDays] = useState(0);
  const [systemLogsDaysAvailable, setSystemLogsDaysAvailable] = useState(0);
  const [systemCollectorEnabled, setSystemCollectorEnabled] = useState('');
  const [systemCollectorSince, setSystemCollectorSince] = useState('');
  const [systemCollectorLastFlushAt, setSystemCollectorLastFlushAt] = useState('');
  const [systemCollectorLastFlushError, setSystemCollectorLastFlushError] = useState('');
  const [systemCollectorPendingBuckets, setSystemCollectorPendingBuckets] = useState(0);

  var fromdate = startdate;
  var todate = selecteddate;
  var rangeparameters = '?from=' + fromdate + '&to=' + todate;


  async function onFetchRequirements() {



    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/admin/statistics/requirements' + rangeparameters;

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



      let receiveddata = data;

      if (receiveddata.availability.met == true) {
        setAvailabilityMet(YES__TEXTLABEL[LANGUAGE]);
      } else {
        setAvailabilityMet(NO__TEXTLABEL[LANGUAGE]);
      }

      if (receiveddata.availability.uniqueUsers.target == null) {
        setUniqueUsersTarget(0);
      } else {
        setUniqueUsersTarget(receiveddata.availability.uniqueUsers.target);
      }

      if (receiveddata.availability.uniqueUsers.actual == null) {
        setUniqueUsersActual(0);
      } else {
        setUniqueUsersActual(receiveddata.availability.uniqueUsers.actual);
      }

      if (receiveddata.availability.uniqueUsers.met == true) {
        setUniqueUsersMet(YES__TEXTLABEL[LANGUAGE]);
      } else {
        setUniqueUsersMet(NO__TEXTLABEL[LANGUAGE]);
      }

      if (receiveddata.availability.uniqueUsers.uniqueLoggedInUsersFromSignInLog == null) {
        setUniqueUsersFromSignInLog(0);
      } else {
        setUniqueUsersFromSignInLog(receiveddata.availability.uniqueUsers.uniqueLoggedInUsersFromSignInLog);
      }

      if (receiveddata.availability.uniqueUsers.byRole.student == null) {
        setByRoleStudent(0);
      } else {
        setByRoleStudent(receiveddata.availability.uniqueUsers.byRole.student);
      }

      if (receiveddata.availability.uniqueUsers.byRole.lecturer == null) {
        setByRoleLecturer(0);
      } else {
        setByRoleLecturer(receiveddata.availability.uniqueUsers.byRole.lecturer);
      }

      if (receiveddata.availability.uniqueUsers.byRole.administrator == null) {
        setByRoleAdministrator(0);
      } else {
        setByRoleAdministrator(receiveddata.availability.uniqueUsers.byRole.administrator);
      }

      if (receiveddata.availability.uptime.database.ok == true) {
        setRequirementsDatabaseOk(YES__TEXTLABEL[LANGUAGE]);
      } else {
        setRequirementsDatabaseOk(NO__TEXTLABEL[LANGUAGE]);
      }

      if (receiveddata.availability.uptime.database.latencyMs == null) {
        setRequirementsDatabaseLatencyMs(0);
      } else {
        setRequirementsDatabaseLatencyMs(receiveddata.availability.uptime.database.latencyMs);
      }

      if (receiveddata.performance.met == true) {
        setRequirementsPerformanceMet(YES__TEXTLABEL[LANGUAGE]);
      } else {
        setRequirementsPerformanceMet(NO__TEXTLABEL[LANGUAGE]);
      }

      if (receiveddata.adoption.met == true) {
        setAdoptionMet(YES__TEXTLABEL[LANGUAGE]);
      } else {
        setAdoptionMet(NO__TEXTLABEL[LANGUAGE]);
      }

      if (receiveddata.adoption.actual.teachersMeetingTarget == null) {
        setTeachersMeetingTarget(0);
      } else {
        setTeachersMeetingTarget(receiveddata.adoption.actual.teachersMeetingTarget);
      }

      if (receiveddata.adoption.actual.teachersWithAnyGroup == null) {
        setTeachersWithAnyGroup(0);
      } else {
        setTeachersWithAnyGroup(receiveddata.adoption.actual.teachersWithAnyGroup);
      }

      if (receiveddata.adoption.actual.qualifyingGroups == null) {
        setQualifyingGroups(0);
      } else {
        setQualifyingGroups(receiveddata.adoption.actual.qualifyingGroups);
      }

      if (receiveddata.coverage.requestStatsSince == null || receiveddata.coverage.requestStatsSince == '') {
        setRequestStatsSince('');
      } else {
        setRequestStatsSince(concatenateexpiration(receiveddata.coverage.requestStatsSince));
      }

      if (receiveddata.coverage.userActivitySince == null) {
        setUserActivitySince('');
      } else {
        setUserActivitySince(receiveddata.coverage.userActivitySince);
      }

      if (receiveddata.coverage.signInLogSince == null || receiveddata.coverage.signInLogSince == '') {
        setSignInLogSince('');
      } else {
        setSignInLogSince(concatenateexpiration(receiveddata.coverage.signInLogSince));
      }

      if (receiveddata.generatedAt == null || receiveddata.generatedAt == '') {
        setRequirementsGeneratedAt('');
      } else {
        setRequirementsGeneratedAt(concatenateexpiration(receiveddata.generatedAt));
      }

    } catch (error) {



    }
  }




  async function onFetchOverview() {



    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/admin/statistics/overview' + rangeparameters;

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



      let receiveddata = data;

      if (receiveddata.totals.organizations.total == null) {
        setOrganizationsTotal(0);
      } else {
        setOrganizationsTotal(receiveddata.totals.organizations.total);
      }

      if (receiveddata.totals.organizations.active == null) {
        setOrganizationsActive(0);
      } else {
        setOrganizationsActive(receiveddata.totals.organizations.active);
      }

      if (receiveddata.totals.users.total == null) {
        setUsersTotal(0);
      } else {
        setUsersTotal(receiveddata.totals.users.total);
      }

      if (receiveddata.totals.users.registrationCompleted == null) {
        setUsersRegistrationCompleted(0);
      } else {
        setUsersRegistrationCompleted(receiveddata.totals.users.registrationCompleted);
      }

      if (receiveddata.totals.accountsByRole.student == null) {
        setAccountsStudent(0);
      } else {
        setAccountsStudent(receiveddata.totals.accountsByRole.student);
      }

      if (receiveddata.totals.accountsByRole.lecturer == null) {
        setAccountsLecturer(0);
      } else {
        setAccountsLecturer(receiveddata.totals.accountsByRole.lecturer);
      }

      if (receiveddata.totals.accountsByRole.administrator == null) {
        setAccountsAdministrator(0);
      } else {
        setAccountsAdministrator(receiveddata.totals.accountsByRole.administrator);
      }

      if (receiveddata.totals.accountsByRole.super == null) {
        setAccountsSuper(0);
      } else {
        setAccountsSuper(receiveddata.totals.accountsByRole.super);
      }

      if (receiveddata.totals.groups.total == null) {
        setGroupsTotal(0);
      } else {
        setGroupsTotal(receiveddata.totals.groups.total);
      }

      if (receiveddata.totals.groups.withStudents == null) {
        setGroupsWithStudents(0);
      } else {
        setGroupsWithStudents(receiveddata.totals.groups.withStudents);
      }

      if (receiveddata.totals.enrollments == null) {
        setEnrollments(0);
      } else {
        setEnrollments(receiveddata.totals.enrollments);
      }

      if (receiveddata.activeUsers.asOf == null) {
        setActiveUsersAsOf('');
      } else {
        setActiveUsersAsOf(receiveddata.activeUsers.asOf);
      }

      if (receiveddata.activeUsers.dau == null) {
        setDau(0);
      } else {
        setDau(receiveddata.activeUsers.dau);
      }

      if (receiveddata.activeUsers.wau == null) {
        setWau(0);
      } else {
        setWau(receiveddata.activeUsers.wau);
      }

      if (receiveddata.activeUsers.mau == null) {
        setMau(0);
      } else {
        setMau(receiveddata.activeUsers.mau);
      }

      if (receiveddata.signIns.inRange == null) {
        setSignInsInRange(0);
      } else {
        setSignInsInRange(receiveddata.signIns.inRange);
      }

      if (receiveddata.signIns.uniqueUsersInRange == null) {
        setSignInsUniqueUsersInRange(0);
      } else {
        setSignInsUniqueUsersInRange(receiveddata.signIns.uniqueUsersInRange);
      }

      if (receiveddata.gamification.activitiesCompleted == null) {
        setActivitiesCompleted(0);
      } else {
        setActivitiesCompleted(receiveddata.gamification.activitiesCompleted);
      }

      if (receiveddata.gamification.badgesEarned == null) {
        setBadgesEarned(0);
      } else {
        setBadgesEarned(receiveddata.gamification.badgesEarned);
      }

      if (receiveddata.gamification.shopPurchases == null) {
        setShopPurchases(0);
      } else {
        setShopPurchases(receiveddata.gamification.shopPurchases);
      }

      if (receiveddata.gamification.rankUps == null) {
        setRankUps(0);
      } else {
        setRankUps(receiveddata.gamification.rankUps);
      }

      if (receiveddata.requests.total == null) {
        setRequestsTotal(0);
      } else {
        setRequestsTotal(receiveddata.requests.total);
      }

      if (receiveddata.requests.averageResponseMs == null) {
        setRequestsAverageResponseMs(0);
      } else {
        setRequestsAverageResponseMs(receiveddata.requests.averageResponseMs);
      }

      if (receiveddata.requests.errors4xx == null) {
        setRequestsErrors4xx(0);
      } else {
        setRequestsErrors4xx(receiveddata.requests.errors4xx);
      }

      if (receiveddata.requests.errors5xx == null) {
        setRequestsErrors5xx(0);
      } else {
        setRequestsErrors5xx(receiveddata.requests.errors5xx);
      }

      if (receiveddata.requests.errorRatePercent == null) {
        setRequestsErrorRatePercent(0);
      } else {
        setRequestsErrorRatePercent(receiveddata.requests.errorRatePercent);
      }

      if (receiveddata.storage.driveUsedBytes == null) {
        setDriveUsedBytes(0);
      } else {
        setDriveUsedBytes(receiveddata.storage.driveUsedBytes);
      }

      if (receiveddata.storage.serverPoolBytes == null) {
        setServerPoolBytes(0);
      } else {
        setServerPoolBytes(receiveddata.storage.serverPoolBytes);
      }

      if (receiveddata.storage.usagePercent == null) {
        setStorageUsagePercent(0);
      } else {
        setStorageUsagePercent(receiveddata.storage.usagePercent);
      }

      if (receiveddata.backup.lastBackupAt == null || receiveddata.backup.lastBackupAt == '') {
        setLastBackupAt('');
      } else {
        setLastBackupAt(concatenateexpiration(receiveddata.backup.lastBackupAt));
      }

      if (receiveddata.backup.lastManualBackupAt == null || receiveddata.backup.lastManualBackupAt == '') {
        setLastManualBackupAt('');
      } else {
        setLastManualBackupAt(concatenateexpiration(receiveddata.backup.lastManualBackupAt));
      }

      if (receiveddata.backup.isManualBackupOverdue == true) {
        setIsManualBackupOverdue(YES__TEXTLABEL[LANGUAGE]);
      } else {
        setIsManualBackupOverdue(NO__TEXTLABEL[LANGUAGE]);
      }

      if (receiveddata.backup.autoBackupsCount == null) {
        setAutoBackupsCount(0);
      } else {
        setAutoBackupsCount(receiveddata.backup.autoBackupsCount);
      }

    } catch (error) {



    }
  }




  async function onFetchActivity() {



    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/admin/statistics/activity' + rangeparameters;

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



      let receiveddata = data;

      if (receiveddata.totals.uniqueActiveUsers == null) {
        setActivityUniqueActiveUsers(0);
      } else {
        setActivityUniqueActiveUsers(receiveddata.totals.uniqueActiveUsers);
      }

      if (receiveddata.totals.registrations == null) {
        setActivityRegistrations(0);
      } else {
        setActivityRegistrations(receiveddata.totals.registrations);
      }

    } catch (error) {



    }
  }




  async function onFetchPerformance() {



    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/admin/statistics/performance' + rangeparameters;

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



      let receiveddata = data;

      if (receiveddata.summary.requests == null) {
        setPerformanceRequests(0);
      } else {
        setPerformanceRequests(receiveddata.summary.requests);
      }

      if (receiveddata.summary.averageResponseMs == null) {
        setPerformanceAverageResponseMs(0);
      } else {
        setPerformanceAverageResponseMs(receiveddata.summary.averageResponseMs);
      }

      if (receiveddata.target.averageResponseMs == null) {
        setPerformanceTargetAverageResponseMs(0);
      } else {
        setPerformanceTargetAverageResponseMs(receiveddata.target.averageResponseMs);
      }

      if (receiveddata.summary.p50Ms == null) {
        setPerformanceP50Ms(0);
      } else {
        setPerformanceP50Ms(receiveddata.summary.p50Ms);
      }

      if (receiveddata.summary.p95Ms == null) {
        setPerformanceP95Ms(0);
      } else {
        setPerformanceP95Ms(receiveddata.summary.p95Ms);
      }

      if (receiveddata.summary.p99Ms == null) {
        setPerformanceP99Ms(0);
      } else {
        setPerformanceP99Ms(receiveddata.summary.p99Ms);
      }

      if (receiveddata.summary.maxMs == null) {
        setPerformanceMaxMs(0);
      } else {
        setPerformanceMaxMs(receiveddata.summary.maxMs);
      }

      if (receiveddata.summary.shareOver2sPercent == null) {
        setPerformanceShareOver2sPercent(0);
      } else {
        setPerformanceShareOver2sPercent(receiveddata.summary.shareOver2sPercent);
      }

      if (receiveddata.summary.peakInFlightRequests == null) {
        setPerformancePeakInFlightRequests(0);
      } else {
        setPerformancePeakInFlightRequests(receiveddata.summary.peakInFlightRequests);
      }

      if (receiveddata.summary.peakDistinctUsers == null) {
        setPerformancePeakDistinctUsers(0);
      } else {
        setPerformancePeakDistinctUsers(receiveddata.summary.peakDistinctUsers);
      }

      if (receiveddata.summary.met == true) {
        setPerformanceMet(YES__TEXTLABEL[LANGUAGE]);
      } else {
        setPerformanceMet(NO__TEXTLABEL[LANGUAGE]);
      }

    } catch (error) {



    }
  }




  async function onFetchTeachers() {



    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/admin/statistics/teachers' + rangeparameters;

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



      let receiveddata = data;

      if (receiveddata.total == null) {
        setTeachersTotal(0);
      } else {
        setTeachersTotal(receiveddata.total);
      }

      if (receiveddata.limit == null) {
        setTeachersLimit(0);
      } else {
        setTeachersLimit(receiveddata.limit);
      }

      if (receiveddata.offset == null) {
        setTeachersOffset(0);
      } else {
        setTeachersOffset(receiveddata.offset);
      }

    } catch (error) {



    }
  }




  async function onFetchOrganizations() {



    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/admin/statistics/organizations' + rangeparameters;

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



      let receiveddata = data;

      if (receiveddata.total == null) {
        setOrganizationsTableTotal(0);
      } else {
        setOrganizationsTableTotal(receiveddata.total);
      }

      if (receiveddata.limit == null) {
        setOrganizationsTableLimit(0);
      } else {
        setOrganizationsTableLimit(receiveddata.limit);
      }

      if (receiveddata.offset == null) {
        setOrganizationsTableOffset(0);
      } else {
        setOrganizationsTableOffset(receiveddata.offset);
      }

    } catch (error) {



    }
  }




  async function onFetchGroupsTop() {



    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/admin/statistics/groups/top' + rangeparameters;

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



      let receiveddata = data;

      if (receiveddata.total == null) {
        setTopGroupsTotal(0);
      } else {
        setTopGroupsTotal(receiveddata.total);
      }

      if (receiveddata.limit == null) {
        setTopGroupsLimit(0);
      } else {
        setTopGroupsLimit(receiveddata.limit);
      }

    } catch (error) {



    }
  }




  async function onFetchSystem() {



    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/admin/statistics/system';

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



      let receiveddata = data;

      if (receiveddata.process.startedAt == null || receiveddata.process.startedAt == '') {
        setSystemProcessStartedAt('');
      } else {
        setSystemProcessStartedAt(concatenateexpiration(receiveddata.process.startedAt));
      }

      if (receiveddata.process.uptimeSeconds == null) {
        setSystemProcessUptimeSeconds(0);
      } else {
        setSystemProcessUptimeSeconds(receiveddata.process.uptimeSeconds);
      }

      if (receiveddata.process.nodeVersion == null) {
        setSystemProcessNodeVersion('');
      } else {
        setSystemProcessNodeVersion(receiveddata.process.nodeVersion);
      }

      if (receiveddata.process.environment == null) {
        setSystemProcessEnvironment('');
      } else {
        setSystemProcessEnvironment(receiveddata.process.environment);
      }

      if (receiveddata.domain.expectedHost == null) {
        setSystemDomainExpectedHost('');
      } else {
        setSystemDomainExpectedHost(receiveddata.domain.expectedHost);
      }

      if (receiveddata.domain.requestHost == null) {
        setSystemDomainRequestHost('');
      } else {
        setSystemDomainRequestHost(receiveddata.domain.requestHost);
      }

      if (receiveddata.domain.servedFromExpectedDomain == true) {
        setSystemDomainServedFromExpectedDomain(YES__TEXTLABEL[LANGUAGE]);
      } else {
        setSystemDomainServedFromExpectedDomain(NO__TEXTLABEL[LANGUAGE]);
      }

      if (receiveddata.database.ok == true) {
        setSystemDatabaseOk(YES__TEXTLABEL[LANGUAGE]);
      } else {
        setSystemDatabaseOk(NO__TEXTLABEL[LANGUAGE]);
      }

      if (receiveddata.database.latencyMs == null) {
        setSystemDatabaseLatencyMs(0);
      } else {
        setSystemDatabaseLatencyMs(receiveddata.database.latencyMs);
      }

      if (receiveddata.database.sizeBytes == null) {
        setSystemDatabaseSizeBytes(0);
      } else {
        setSystemDatabaseSizeBytes(receiveddata.database.sizeBytes);
      }

      if (receiveddata.database.startedAt == null || receiveddata.database.startedAt == '') {
        setSystemDatabaseStartedAt('');
      } else {
        setSystemDatabaseStartedAt(concatenateexpiration(receiveddata.database.startedAt));
      }

      if (receiveddata.database.activeConnections == null) {
        setSystemDatabaseActiveConnections(0);
      } else {
        setSystemDatabaseActiveConnections(receiveddata.database.activeConnections);
      }

      if (receiveddata.database.version == null) {
        setSystemDatabaseVersion('');
      } else {
        setSystemDatabaseVersion(receiveddata.database.version);
      }

      if (receiveddata.backup.lastBackupAt == null || receiveddata.backup.lastBackupAt == '') {
        setSystemLastBackupAt('');
      } else {
        setSystemLastBackupAt(concatenateexpiration(receiveddata.backup.lastBackupAt));
      }

      if (receiveddata.backup.lastAutoBackupAt == null || receiveddata.backup.lastAutoBackupAt == '') {
        setSystemLastAutoBackupAt('');
      } else {
        setSystemLastAutoBackupAt(concatenateexpiration(receiveddata.backup.lastAutoBackupAt));
      }

      if (receiveddata.backup.lastManualBackupAt == null || receiveddata.backup.lastManualBackupAt == '') {
        setSystemLastManualBackupAt('');
      } else {
        setSystemLastManualBackupAt(concatenateexpiration(receiveddata.backup.lastManualBackupAt));
      }

      if (receiveddata.backup.isManualBackupOverdue == true) {
        setSystemIsManualBackupOverdue(YES__TEXTLABEL[LANGUAGE]);
      } else {
        setSystemIsManualBackupOverdue(NO__TEXTLABEL[LANGUAGE]);
      }

      if (receiveddata.backup.autoBackupsCount == null) {
        setSystemAutoBackupsCount(0);
      } else {
        setSystemAutoBackupsCount(receiveddata.backup.autoBackupsCount);
      }

      if (receiveddata.backup.totalStorageSizeBytes == null) {
        setSystemTotalStorageSizeBytes(0);
      } else {
        setSystemTotalStorageSizeBytes(receiveddata.backup.totalStorageSizeBytes);
      }

      if (receiveddata.logs.retentionDays == null) {
        setSystemLogsRetentionDays(0);
      } else {
        setSystemLogsRetentionDays(receiveddata.logs.retentionDays);
      }

      if (receiveddata.logs.daysAvailable == null) {
        setSystemLogsDaysAvailable(0);
      } else {
        setSystemLogsDaysAvailable(receiveddata.logs.daysAvailable);
      }

      if (receiveddata.collector.enabled == true) {
        setSystemCollectorEnabled(YES__TEXTLABEL[LANGUAGE]);
      } else {
        setSystemCollectorEnabled(NO__TEXTLABEL[LANGUAGE]);
      }

      if (receiveddata.collector.since == null || receiveddata.collector.since == '') {
        setSystemCollectorSince('');
      } else {
        setSystemCollectorSince(concatenateexpiration(receiveddata.collector.since));
      }

      if (receiveddata.collector.lastFlushAt == null || receiveddata.collector.lastFlushAt == '') {
        setSystemCollectorLastFlushAt('');
      } else {
        setSystemCollectorLastFlushAt(concatenateexpiration(receiveddata.collector.lastFlushAt));
      }

      if (receiveddata.collector.lastFlushError == null) {
        setSystemCollectorLastFlushError('');
      } else {
        setSystemCollectorLastFlushError(receiveddata.collector.lastFlushError);
      }

      if (receiveddata.collector.pendingBuckets == null) {
        setSystemCollectorPendingBuckets(0);
      } else {
        setSystemCollectorPendingBuckets(receiveddata.collector.pendingBuckets);
      }

    } catch (error) {



    }
  }




  useEffect(() => {
    onFetchRequirements();
    onFetchOverview();
    onFetchActivity();
    onFetchPerformance();
    onFetchTeachers();
    onFetchOrganizations();
    onFetchGroupsTop();
    onFetchSystem();
  }, [startdate, selecteddate]);




  return (
    <div>
      <div>
        <div style = {{width: '98%', height: '7%', position: 'absolute', top: '1vh', left: '5%', color: 'var(--text-primary)', fontSize: '28px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', paddingLeft: '1%'}}><span>{STATISTICSSECTION__TEXTLABEL[LANGUAGE]}</span></div>

        <div style = {{width: '98%', top: '9vh', position: 'absolute', left: '1%', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: '5vh'}}>

          <div style = {{width: '90%', position: 'relative', left: '0%', backgroundColor: 'var(--bg-surface)', borderRadius: '16px', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '1%', paddingRight: '1%', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: '2vw', marginBottom: '2vh'}}>
            <div style = {{width: '25%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '1vw'}}>
              <div style = {{color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500}}><span>{STARTDATELABEL__TEXTLABEL[LANGUAGE]}</span></div>
              <input type = "date" onChange = {(event) => setSelectedstart(event.target.value)} style = {{backgroundColor: 'var(--bg-elevated)', width: '60%', height: '5vh', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', borderRadius: '8px', paddingLeft: '1%'}} value = {startdate} onFocus = {(event) => (event.target.style.border = '2px solid var(--color-accent)')} onBlur = {(event) => (event.target.style.border = '')}/>
            </div>
            <div style = {{width: '25%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '1vw'}}>
              <div style = {{color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500}}><span>{DATEPICKERLABEL__TEXTLABEL[LANGUAGE]}</span></div>
              <input type = "date" onChange = {(event) => setSelecteddate(event.target.value)} style = {{backgroundColor: 'var(--bg-elevated)', width: '40%', height: '5vh', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', borderRadius: '8px', paddingLeft: '1%'}} value = {selecteddate} onFocus = {(event) => (event.target.style.border = '2px solid var(--color-accent)')} onBlur = {(event) => (event.target.style.border = '')}/>
            </div>
          </div>

          <div style = {{width: '90%', position: 'relative', left: '0%', display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: '5%', marginBottom: '2vh'}}>
            <div style = {{width: '50%', position: 'relative', display: 'flex', flexDirection: 'column', gap: '2vh'}}>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{TOTALSHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ORGANIZATIONSTOTAL__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(organizationsTotal)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ORGANIZATIONSACTIVE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(organizationsActive)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{USERSTOTAL__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(usersTotal)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{REGISTRATIONSCOMPLETED__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(usersRegistrationCompleted)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ACCOUNTSSTUDENT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(accountsStudent)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ACCOUNTSLECTURER__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(accountsLecturer)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ACCOUNTSADMINISTRATOR__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(accountsAdministrator)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ACCOUNTSSUPER__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(accountsSuper)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{GROUPSTOTAL__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(groupsTotal)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{GROUPSWITHSTUDENTS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(groupsWithStudents)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ENROLLMENTS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(enrollments)}</span></div>
                </div>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{GAMIFICATIONHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ACTIVITIESCOMPLETED__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(activitiesCompleted)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{BADGESEARNED__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(badgesEarned)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SHOPPURCHASES__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(shopPurchases)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{RANKUPS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(rankUps)}</span></div>
                </div>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{RESPONSETIMESHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{PERFORMANCEREQUESTS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(performanceRequests)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{PERFORMANCEAVERAGERESPONSE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(performanceAverageResponseMs)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{PERFORMANCETARGETAVERAGERESPONSE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(performanceTargetAverageResponseMs)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{PERFORMANCEP50MS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(performanceP50Ms)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{PERFORMANCEP95MS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(performanceP95Ms)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{PERFORMANCEP99MS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(performanceP99Ms)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{PERFORMANCEMAXMS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(performanceMaxMs)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{PERFORMANCESHAREOVER2SPERCENT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(performanceShareOver2sPercent)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{PERFORMANCEPARALELREQUESTS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(performancePeakInFlightRequests)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{PERFORMANCEPARALELUSERS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(performancePeakDistinctUsers)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{PERFORMANCEMET__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{performanceMet}</span></div>
                </div>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{STORAGEHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{DRIVEUSED__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(driveUsedBytes)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SERVERCAPACITY__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(serverPoolBytes)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{STORAGEUSAGE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(storageUsagePercent)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{LASTBACKUPDATE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(lastBackupAt)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{LASTMANUALBACKUPDATE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(lastManualBackupAt)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{MANUALBACKUPOVERDUE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{isManualBackupOverdue}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{AUTOBACKUPSCOUNT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(autoBackupsCount)}</span></div>
                </div>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{TEACHERSHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{TEACHERSTOTAL__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(teachersTotal)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{TEACHERSLIMIT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(teachersLimit)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{TEACHERSOFFSET__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(teachersOffset)}</span></div>
                </div>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{TOPGROUPSHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{TOPGROUPSTOTAL__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(topGroupsTotal)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{TOPGROUPSLIMIT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(topGroupsLimit)}</span></div>
                </div>
              </div>
            </div>
            <div style = {{width: '45%', position: 'relative', display: 'flex', flexDirection: 'column', gap: '2vh'}}>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{ACTIVEUSERSHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ACTIVEUSERSASOF__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(activeUsersAsOf)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{DAU__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(dau)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{WAU__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(wau)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{MAU__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(mau)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SIGNINSINRANGE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(signInsInRange)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SIGNINSUNIQUEUSERS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(signInsUniqueUsersInRange)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ACTIVITYUNIQUEACTIVEUSERS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(activityUniqueActiveUsers)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ACTIVITYREGISTRATIONS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(activityRegistrations)}</span></div>
                </div>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{REQUESTSHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{REQUESTSTOTAL__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(requestsTotal)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{REQUESTSAVERAGERESPONSE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(requestsAverageResponseMs)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{REQUESTSERRORS4__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(requestsErrors4xx)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{REQUESTSERRORS5__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(requestsErrors5xx)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{REQUESTSERRORRATEPERCENT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(requestsErrorRatePercent)}</span></div>
                </div>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{REQUIREMENTSHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{AVAILABILITYMET__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{availabilityMet}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{UNIQUEUSERSTARGET__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(uniqueUsersTarget)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{UNIQUEUSERSACTUAL__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(uniqueUsersActual)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{UNIQUEUSERSMET__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{uniqueUsersMet}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{UNIQUEUSERSFROMSIGNINLOG__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(uniqueUsersFromSignInLog)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{BYROLESTUDENT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(byRoleStudent)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{BYROLELECTURER__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(byRoleLecturer)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{BYROLEADMINISTRATOR__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(byRoleAdministrator)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{REQUIREMENTSDATABASEOK__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{requirementsDatabaseOk}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{REQUIREMENTSDATABASELATENCY__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(requirementsDatabaseLatencyMs)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{REQUIREMENTSPERFORMANCEMET__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{requirementsPerformanceMet}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ADOPTIONMET__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{adoptionMet}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{TEACHERSMEETINGTARGET__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(teachersMeetingTarget)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{TEACHERSWITHANYGROUP__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(teachersWithAnyGroup)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{QUALIFYINGGROUPS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(qualifyingGroups)}</span></div>
                </div>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{COVERAGEHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{REQUESTSTATSSINCE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(requestStatsSince)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{USERACTIVITYSINCE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(userActivitySince)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SIGNINLOGSINCE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(signInLogSince)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{REQUIREMENTSGENERATEDAT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(requirementsGeneratedAt)}</span></div>
                </div>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{ORGANIZATIONSTABLEHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ORGANIZATIONSTABLETOTAL__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(organizationsTableTotal)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ORGANIZATIONSTABLELIMIT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(organizationsTableLimit)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{ORGANIZATIONSTABLEOFFSET__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(organizationsTableOffset)}</span></div>
                </div>
              </div>
            </div>
          </div>

          <Divider className = "group-main-subpage__divider"/>

          <div style = {{width: '90%', position: 'relative', left: '0%', color: 'var(--text-primary)', fontSize: '22px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginTop: '2vh', marginBottom: '2vh'}}><span>{SYSTEMSECTION__TEXTLABEL[LANGUAGE]}</span></div>
          <div style = {{width: '90%', position: 'relative', left: '0%', display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: '5%'}}>
            <div style = {{width: '50%', position: 'relative', display: 'flex', flexDirection: 'column', gap: '2vh'}}>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{SYSTEMPROCESSHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMPROCESSSTARTEDAT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemProcessStartedAt)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMPROCESSUPTIMESECONDS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemProcessUptimeSeconds)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMPROCESSNODEVERSION__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemProcessNodeVersion)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMPROCESSENVIRONMENT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemProcessEnvironment)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMDOMAINEXPECTEDHOST__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemDomainExpectedHost)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMDOMAINREQUESTHOST__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemDomainRequestHost)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMDOMAINSERVEDFROMEXPECTEDDOMAIN__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{systemDomainServedFromExpectedDomain}</span></div>
                </div>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{SYSTEMBACKUPHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMLASTBACKUPDATE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemLastBackupAt)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMLASTAUTOBACKUPAT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemLastAutoBackupAt)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMLASTMANUALBACKUPDATE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemLastManualBackupAt)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMMANUALBACKUPOVERDUE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{systemIsManualBackupOverdue}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMAUTOBACKUPSNUMBER__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemAutoBackupsCount)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMTOTALSTORAGESIZE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemTotalStorageSizeBytes)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMLOGSRETENTIONDAYS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemLogsRetentionDays)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMLOGSDAYSAVAILABLE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemLogsDaysAvailable)}</span></div>
                </div>
              </div>
            </div>
            <div style = {{width: '45%', position: 'relative', display: 'flex', flexDirection: 'column', gap: '2vh'}}>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{SYSTEMDATABASEHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMDATABASEOK__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{systemDatabaseOk}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMDATABASELATENCYMS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemDatabaseLatencyMs)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMDATABASESIZEBYTES__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemDatabaseSizeBytes)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMDATABASESTARTEDAT__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemDatabaseStartedAt)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMDATABASEACTIVECONNECTIONS__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemDatabaseActiveConnections)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMDATABASEVERSION__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemDatabaseVersion)}</span></div>
                </div>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', width: '100%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.75vh', paddingTop: '1.5vh', paddingBottom: '1.5vh', paddingLeft: '2.5%', paddingRight: '2.5%'}}>
                <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', marginBottom: '0.5vh'}}><span>{SYSTEMCOLLECTORHEADER__TEXTLABEL[LANGUAGE]}</span></div>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMCOLLECTORENABLED__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{systemCollectorEnabled}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMCOLLECTORSINCE__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemCollectorSince)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMCOLLECTORLAST__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemCollectorLastFlushAt)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMCOLLECTORLASTERROR__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemCollectorLastFlushError)}</span></div>
                </div>
                <Divider className = "group-main-subpage__divider"/>
                <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginTop: '-0vh'}}>
                  <div style = {{width: '60%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-start'}}><span>{SYSTEMCOLLECTORPENDING__TEXTLABEL[LANGUAGE]}</span></div>
                  <div style = {{width: '40%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-primary)', fontWeight: 900}}><span>{preparevalue(systemCollectorPendingBuckets)}</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

