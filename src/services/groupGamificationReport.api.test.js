import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchGamificationReport, fetchShopReport } from './groupGamificationReport.api.js';
import {
  downloadGamificationCsv,
  downloadGroupReport,
  downloadShopCsv,
  downloadStageReport,
  downloadStudentReport,
} from './groupReports.api.js';
import { buildGamificationReportFixture, buildShopReportFixture } from '../pages/groups/group-report/groupReportFixture.js';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function lastRequestUrl(fetchMock) {
  return String(fetchMock.mock.calls.at(-1)[0]);
}

describe('groupGamificationReport.api (JSON)', () => {
  let fetchMock;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the report on 200 and never asks for CSV', async () => {
    const fixture = buildGamificationReportFixture();
    fetchMock.mockResolvedValue(jsonResponse(fixture));

    const result = await fetchGamificationReport(100001);

    expect(result).toEqual({ ok: true, status: 200, report: fixture });
    expect(lastRequestUrl(fetchMock)).toMatch(/\/groups\/100001\/reports\/gamification$/);
    expect(lastRequestUrl(fetchMock)).not.toContain('format=csv');
  });

  it('requests the shop report with and without detail', async () => {
    fetchMock.mockResolvedValue(jsonResponse(buildShopReportFixture()));

    await fetchShopReport(100001);
    expect(lastRequestUrl(fetchMock)).toMatch(/\/groups\/100001\/reports\/shop$/);

    await fetchShopReport(100001, { detail: true });
    expect(lastRequestUrl(fetchMock)).toMatch(/\/groups\/100001\/reports\/shop\?detail=1$/);
    expect(lastRequestUrl(fetchMock)).not.toContain('format=csv');
  });

  it.each([
    [400, /Nieprawidłowe żądanie/],
    [403, /Brak uprawnień/],
    [404, /Nie znaleziono grupy/],
    [500, /Błąd serwera/],
    [503, /Błąd serwera/],
    [418, /Nie udało się pobrać raportu/],
  ])('maps HTTP %i to a readable message', async (status, pattern) => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'internal detail' }, status));

    const result = await fetchGamificationReport(100001);

    expect(result.ok).toBe(false);
    expect(result.status).toBe(status);
    expect(result.report).toBeNull();
    expect(result.error).toMatch(pattern);
    expect(result.error).not.toContain('internal detail');
  });

  it('reports a network error with status 0', async () => {
    fetchMock.mockRejectedValue(new Error('Failed to fetch'));

    const result = await fetchShopReport(100001);

    expect(result).toEqual({ ok: false, status: 0, report: null, error: 'Failed to fetch' });
  });

  it('rejects a missing group id without calling the API', async () => {
    const result = await fetchGamificationReport('');

    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('groupReports.api (CSV downloads)', () => {
  let fetchMock;
  let anchor;

  beforeEach(() => {
    fetchMock = vi.fn().mockImplementation(async () =>
      new Response('a;b', { status: 200, headers: { 'content-type': 'text/csv' } }));
    vi.stubGlobal('fetch', fetchMock);
    URL.createObjectURL = vi.fn(() => 'blob:test');
    URL.revokeObjectURL = vi.fn();
    anchor = null;
    const originalCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      const element = originalCreate(tag);
      if (tag === 'a') {
        anchor = element;
        element.click = vi.fn();
      }
      return element;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('downloads gamification CSV with the default filename', async () => {
    await downloadGamificationCsv(100001);

    expect(lastRequestUrl(fetchMock)).toMatch(/\/groups\/100001\/reports\/gamification\?format=csv$/);
    expect(anchor.download).toBe('report-gamification-100001.csv');
  });

  it('downloads shop CSV with and without detail', async () => {
    await downloadShopCsv(100001);
    expect(lastRequestUrl(fetchMock)).toMatch(/\/groups\/100001\/reports\/shop\?format=csv$/);
    expect(anchor.download).toBe('report-shop-100001.csv');

    await downloadShopCsv(100001, { detail: true });
    expect(lastRequestUrl(fetchMock)).toMatch(/\/groups\/100001\/reports\/shop\?format=csv&detail=1$/);
  });

  it('prefers the filename from Content-Disposition', async () => {
    fetchMock.mockImplementation(async () =>
      new Response('a;b', {
        status: 200,
        headers: { 'Content-Disposition': 'attachment; filename="report-gamification-100001.csv"' },
      }));

    await downloadGamificationCsv(100001);

    expect(anchor.download).toBe('report-gamification-100001.csv');
  });

  it('surfaces the backend message on failure', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ message: 'Forbidden resource' }, 403));

    await expect(downloadShopCsv(100001)).rejects.toThrow('Forbidden resource');
  });

  it('keeps the three existing downloads on their original URLs and filenames', async () => {
    await downloadGroupReport(7);
    expect(lastRequestUrl(fetchMock)).toMatch(/\/groups\/7\/reports\/group$/);
    expect(anchor.download).toBe('report-group.csv');

    await downloadStageReport(7, 3);
    expect(lastRequestUrl(fetchMock)).toMatch(/\/groups\/7\/reports\/stage\/3$/);
    expect(anchor.download).toBe('report-stage.csv');

    await downloadStudentReport(7, 9);
    expect(lastRequestUrl(fetchMock)).toMatch(/\/groups\/7\/reports\/student\/9$/);
    expect(anchor.download).toBe('report-student.csv');
  });
});
