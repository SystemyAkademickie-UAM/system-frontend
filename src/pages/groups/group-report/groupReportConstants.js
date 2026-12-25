/**
 * @file groupReportConstants.js
 * @description Stałe interfejsu raportu całej grupy (zakładki, rozmiary stron).
 */

export const REPORT_TAB = Object.freeze({
  students: 'students',
  activities: 'activities',
  shop: 'shop',
});

export const STUDENTS_PAGE_SIZE = 25;
export const MATRIX_PAGE_SIZE = 25;
export const HTTP_FORBIDDEN_STATUS = 403;

/** Class toggled on `<html>` while the report is being printed (shell reset in GroupReportPrint.css). */
export const PRINTING_ROOT_CLASS = 'is-printing-group-report';

export const PRINT_MAX_FRACTION_DIGITS = 1;

/** Activity columns in one print-matrix block. Matches the PDF. */
export const PRINT_MATRIX_COLUMN_LIMIT = 14;
