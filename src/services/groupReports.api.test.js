import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { downloadReport, fetchReportPdfBlob, parseAttachmentFilename } from './groupReports.api.js';

const GROUP_ID = 100007;
const STATUS_FORBIDDEN = 403;
const STATUS_NOT_FOUND = 404;
const STATUS_PAYLOAD_TOO_LARGE = 413;

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function fileResponse(contentDisposition) {
  const headers = contentDisposition ? { 'Content-Disposition': contentDisposition } : {};
  return new Response('a;b', { status: 200, headers });
}

function lastRequestUrl(fetchMock) {
  return new URL(String(fetchMock.mock.calls.at(-1)[0]), 'https://app.example.test');
}

describe('parseAttachmentFilename', () => {
  it('returns null without a header', () => {
    expect(parseAttachmentFilename(null)).toBeNull();
  });

  it('reads the plain filename parameter', () => {
    expect(parseAttachmentFilename('attachment; filename="raport-grupa-efef-2026-12-14.pdf"'))
      .toBe('raport-grupa-efef-2026-12-14.pdf');
  });

  it('prefers filename* and decodes non-ASCII characters', () => {
    const header = 'attachment; filename="raport-uczestnik-_aneta.csv"; '
      + `filename*=UTF-8''raport-uczestnik-%C5%BBaneta-%C5%81%C4%99kawska.csv`;
    expect(parseAttachmentFilename(header)).toBe('raport-uczestnik-Żaneta-Łękawska.csv');
  });

  it('decodes parentheses, apostrophes and asterisks encoded per RFC 8187', () => {
    const header = `attachment; filename="a.csv"; filename*=UTF-8''a%20%28b%29%27%2A.csv`;
    expect(parseAttachmentFilename(header)).toBe("a (b)'*.csv");
  });
});

describe('downloadReport', () => {
  let fetchMock;
  let anchor;

  beforeEach(() => {
    fetchMock = vi.fn().mockImplementation(async () => fileResponse('attachment; filename="raport-grupa-efef-2026-12-14.pdf"'));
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
    document.cookie = 'CURRENTLANGUAGE=polish';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    ['gamification', {}, '/groups/100007/reports/gamification'],
    ['shop', {}, '/groups/100007/reports/shop'],
    ['completions', {}, '/groups/100007/reports/group'],
    ['stage', { stageId: 3 }, '/groups/100007/reports/stage/3'],
    ['participant', { accountId: 9 }, '/groups/100007/reports/student/9'],
  ])('requests %s on its path with format, lang and download=1', async (type, params, path) => {
    await downloadReport({ groupId: GROUP_ID, type, format: 'xml', lang: 'en', params });

    const url = lastRequestUrl(fetchMock);
    expect(url.pathname.endsWith(path)).toBe(true);
    expect(url.searchParams.get('format')).toBe('xml');
    expect(url.searchParams.get('lang')).toBe('en');
    expect(url.searchParams.get('download')).toBe('1');
    expect(fetchMock.mock.calls.at(-1)[1]).toMatchObject({ method: 'GET', credentials: 'include' });
  });

  it('sends detail=1 only for the shop report', async () => {
    await downloadReport({ groupId: GROUP_ID, type: 'shop', format: 'json', lang: 'pl', params: { detail: true } });
    expect(lastRequestUrl(fetchMock).searchParams.get('detail')).toBe('1');

    await downloadReport({ groupId: GROUP_ID, type: 'shop', format: 'json', lang: 'pl', params: { detail: false } });
    expect(lastRequestUrl(fetchMock).searchParams.has('detail')).toBe(false);

    await downloadReport({ groupId: GROUP_ID, type: 'gamification', format: 'json', lang: 'pl', params: { detail: true } });
    expect(lastRequestUrl(fetchMock).searchParams.has('detail')).toBe(false);
  });

  it('sends the gamification filters, skipping empty ones', async () => {
    await downloadReport({
      groupId: GROUP_ID,
      type: 'gamification',
      format: 'pdf',
      lang: 'pl',
      params: { rankId: 'none', stageId: '2', onlyIncomplete: true, q: 'Łukasz & Co' },
    });
    let query = lastRequestUrl(fetchMock).searchParams;
    expect(query.get('rankId')).toBe('none');
    expect(query.get('stageId')).toBe('2');
    expect(query.get('onlyIncomplete')).toBe('1');
    expect(query.get('q')).toBe('Łukasz & Co');

    await downloadReport({
      groupId: GROUP_ID,
      type: 'gamification',
      format: 'pdf',
      lang: 'pl',
      params: { rankId: '', stageId: '', onlyIncomplete: false, q: '' },
    });
    query = lastRequestUrl(fetchMock).searchParams;
    ['rankId', 'stageId', 'onlyIncomplete', 'q'].forEach((key) => expect(query.has(key)).toBe(false));
  });

  it('requires the stage and participant ids without calling the API', async () => {
    await expect(downloadReport({ groupId: GROUP_ID, type: 'stage', format: 'csv', lang: 'pl' })).rejects.toThrow('stageId');
    await expect(downloadReport({ groupId: GROUP_ID, type: 'participant', format: 'csv', lang: 'pl' })).rejects.toThrow('accountId');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('saves the file under the name from filename* (non-ASCII) and returns it', async () => {
    fetchMock.mockImplementation(async () => fileResponse(
      `attachment; filename="raport-grupa-_od_-2026-12-14.pdf"; filename*=UTF-8''raport-grupa-%C5%81%C3%B3d%C5%BA-2026-12-14.pdf`,
    ));

    const result = await downloadReport({ groupId: GROUP_ID, type: 'gamification', format: 'pdf', lang: 'pl' });

    expect(result).toEqual({ filename: 'raport-grupa-Łódź-2026-12-14.pdf' });
    expect(anchor.download).toBe('raport-grupa-Łódź-2026-12-14.pdf');
    expect(anchor.click).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test');
  });

  it('falls back to the backend naming rule when Content-Disposition is unreadable', async () => {
    fetchMock.mockImplementation(async () => fileResponse(null));

    const result = await downloadReport({
      groupId: GROUP_ID,
      type: 'stage',
      format: 'csv',
      lang: 'pl',
      params: { stageId: 4 },
      nameHints: { groupName: 'efef', stageName: 'Wprowadzenie', generatedAt: '2026-12-13T23:30:00Z' },
    });

    expect(result.filename).toBe('raport-etap-wprowadzenie-efef-2026-12-14.csv');
    expect(anchor.download).toBe('raport-etap-wprowadzenie-efef-2026-12-14.csv');
  });

  it('falls back to a .zip name for the group report CSV', async () => {
    fetchMock.mockImplementation(async () => fileResponse(null));

    const result = await downloadReport({
      groupId: GROUP_ID,
      type: 'gamification',
      format: 'csv',
      lang: 'pl',
      nameHints: { groupName: 'efef', generatedAt: '2026-12-13T23:30:00Z' },
    });

    expect(result.filename).toBe('raport-grupa-efef-2026-12-14.zip');
  });

  it('falls back to the group id when the group name is unknown', async () => {
    fetchMock.mockImplementation(async () => fileResponse(null));

    const result = await downloadReport({
      groupId: GROUP_ID,
      type: 'participant',
      format: 'xml',
      lang: 'en',
      params: { accountId: 9 },
      nameHints: { surname: 'Łękawska', generatedAt: '2026-12-14T10:00:00Z' },
    });

    expect(result.filename).toBe('report-participant-lekawska-group-100007-2026-12-14.xml');
  });

  it.each([
    [STATUS_FORBIDDEN, { message: 'Forbidden resource' }, 'Forbidden resource'],
    [STATUS_NOT_FOUND, { message: 'Group not found' }, 'Group not found'],
  ])('surfaces the server message for %i', async (status, body, message) => {
    fetchMock.mockImplementation(async () => jsonResponse(body, status));

    await expect(downloadReport({ groupId: GROUP_ID, type: 'shop', format: 'csv', lang: 'pl' })).rejects.toThrow(message);
    expect(anchor).toBeNull();
  });

  it('maps 413 to the localized "too many participants" message', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ message: 'PDF too large' }, STATUS_PAYLOAD_TOO_LARGE));

    await expect(downloadReport({ groupId: GROUP_ID, type: 'gamification', format: 'pdf', lang: 'pl' }))
      .rejects.toThrow(/zbyt wielu uczestników/);
  });

  it('falls back to a readable message for an empty error body', async () => {
    fetchMock.mockImplementation(async () => new Response('', { status: STATUS_FORBIDDEN }));

    await expect(downloadReport({ groupId: GROUP_ID, type: 'shop', format: 'csv', lang: 'pl' })).rejects.toThrow(/Brak uprawnień/);
  });
});

describe('fetchReportPdfBlob', () => {
  let fetchMock;

  beforeEach(() => {
    fetchMock = vi.fn().mockImplementation(async () => new Response('%PDF-1.4', {
      status: 200,
      headers: {
        'content-type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="raport-grupa-efef-2026-12-14.pdf"',
      },
    }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns a PDF blob and the attachment file name', async () => {
    const result = await fetchReportPdfBlob({ groupId: GROUP_ID, type: 'gamification', lang: 'pl' });
    expect(result.filename).toBe('raport-grupa-efef-2026-12-14.pdf');
    expect(result.blob.type).toBe('application/pdf');
    const url = lastRequestUrl(fetchMock);
    expect(url.searchParams.get('format')).toBe('pdf');
    expect(url.searchParams.get('lang')).toBe('pl');
  });

  it('throws the described error on failure', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ message: 'Forbidden resource' }, STATUS_FORBIDDEN));
    await expect(fetchReportPdfBlob({ groupId: GROUP_ID, type: 'shop', lang: 'en' }))
      .rejects.toThrow('Forbidden resource');
  });
});
