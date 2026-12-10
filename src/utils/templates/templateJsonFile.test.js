import { describe, expect, it } from 'vitest';
import {
  buildTemplateExportFilename,
  GROUP_TEMPLATE_JSON_FORMAT,
  GROUP_TEMPLATE_JSON_FORMAT_VERSION,
  parseTemplateImportJson,
} from './templateJsonFile.js';

const SAMPLE_DATA = {
  group: { name: 'Grupa Algorytmy', subjectName: 'Algorytmy' },
  badges: [],
  ranks: [],
  itemCategories: [],
  items: [],
  posts: [],
  stages: [],
};

describe('templateJsonFile', () => {
  it('parses a gallery export envelope', () => {
    const raw = JSON.stringify({
      format: GROUP_TEMPLATE_JSON_FORMAT,
      formatVersion: GROUP_TEMPLATE_JSON_FORMAT_VERSION,
      templates: [
        { name: 'Szablon A', description: 'Opis', isPublic: true, data: SAMPLE_DATA },
        { name: 'Szablon B', description: null, isPublic: false, data: SAMPLE_DATA },
      ],
    });

    const parsed = parseTemplateImportJson(raw);
    expect(parsed.ok).toBe(true);
    expect(parsed.payload.templates).toHaveLength(2);
    expect(parsed.payload.templates[0].name).toBe('Szablon A');
    expect(parsed.payload.templates[1].isPublic).toBe(false);
  });

  it('parses a single template JSON object', () => {
    const raw = JSON.stringify({
      name: 'Pojedynczy szablon',
      isPublic: false,
      data: SAMPLE_DATA,
    });

    const parsed = parseTemplateImportJson(raw);
    expect(parsed.ok).toBe(true);
    expect(parsed.payload.templates).toHaveLength(1);
    expect(parsed.payload.templates[0].name).toBe('Pojedynczy szablon');
  });

  it('rejects empty text, malformed JSON, unsupported format/version, and empty templates', () => {
    expect(parseTemplateImportJson('   ')).toEqual({ ok: false, errorCode: 'empty' });
    expect(parseTemplateImportJson('{bad-json').ok).toBe(false);
    expect(
      parseTemplateImportJson(
        JSON.stringify({
          format: 'other-app',
          formatVersion: 1,
          templates: [{ name: 'A', data: SAMPLE_DATA }],
        }),
      ),
    ).toEqual({ ok: false, errorCode: 'unsupportedFormat', detail: 'other-app' });
    expect(
      parseTemplateImportJson(
        JSON.stringify({
          format: GROUP_TEMPLATE_JSON_FORMAT,
          formatVersion: 99,
          templates: [{ name: 'A', data: SAMPLE_DATA }],
        }),
      ),
    ).toEqual({ ok: false, errorCode: 'unsupportedVersion', detail: '99' });
    expect(
      parseTemplateImportJson(
        JSON.stringify({
          format: GROUP_TEMPLATE_JSON_FORMAT,
          formatVersion: 1,
          templates: [],
        }),
      ),
    ).toEqual({ ok: false, errorCode: 'noTemplates' });
  });

  it('builds sanitized export filenames for gallery, favorites, my templates, and single template', () => {
    expect(buildTemplateExportFilename({ scope: 'public' })).toMatch(
      /^maq-templates-gallery-\d{4}-\d{2}-\d{2}\.json$/,
    );
    expect(buildTemplateExportFilename({ scope: 'public', favoritesOnly: true })).toMatch(
      /^maq-templates-favorites-\d{4}-\d{2}-\d{2}\.json$/,
    );
    expect(buildTemplateExportFilename({ scope: 'my' })).toMatch(
      /^maq-templates-my-\d{4}-\d{2}-\d{2}\.json$/,
    );
    expect(buildTemplateExportFilename({ singleTemplateName: 'Zażółć Gęślą' })).toMatch(
      /^maq-template-zazolc-gesla-\d{4}-\d{2}-\d{2}\.json$/,
    );
  });
});
