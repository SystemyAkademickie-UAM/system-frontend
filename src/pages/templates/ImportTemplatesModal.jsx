/**
 * @file ImportTemplatesModal.jsx
 * @description Modal importu galerii lub pojedynczych szablonów z pliku JSON.
 */

import { useEffect, useId, useRef, useState } from 'react';
import { Button, Modal } from '../../components/ui/index.js';
import { importGroupTemplatesJson } from '../../services/groupTemplates.api.js';
import { READLANGUAGECOOKIE } from '../../utils/LANGUAGECOOKIE.js';
import {
  MAX_TEMPLATE_IMPORT_COUNT,
  MAX_TEMPLATE_JSON_FILE_BYTES,
  parseTemplateImportJson,
} from '../../utils/templates/templateJsonFile.js';
import { getTemplateSummaryStats } from './groupSnapshotForTemplate.js';
import './ImportTemplatesModal.css';

const TEXTS = {
  polish: {
    title: 'Importuj szablony z pliku JSON',
    subtitle: 'Wgraj plik wyeksportowany z galerii lub pojedynczego szablonu grupy.',
    fileLabel: 'Plik JSON szablonów',
    chooseFileButton: 'Wybierz plik JSON',
    dropHint: 'lub upuść plik .json tutaj (maks. 5 MB)',
    selectedFile: 'Wybrany plik',
    clearFile: 'Usuń wybór',
    previewTitle: 'Szablony do zaimportowania',
    badgesWord: 'odznak',
    ranksWord: 'rang',
    itemsWord: 'przedmiotów',
    stagesWord: 'etapów',
    visibilityLegend: 'Widoczność zaimportowanych szablonów',
    visPrivate: 'Zapisz jako prywatne (tylko w „Moje szablony”)',
    visPreserve: 'Zachowaj widoczność zapisaną w pliku',
    visPublic: 'Udostępnij od razu w galerii publicznej',
    duplicateLegend: 'Gdy szablon o takiej nazwie już istnieje w „Moje szablony”',
    dupRename: 'Zapisz jako kopię z dopiskiem (import), np. „Kurs (import)”',
    dupSkip: 'Pomiń szablon i nie importuj go ponownie',
    cancel: 'Anuluj',
    submit: 'Importuj szablony',
    submitting: 'Importowanie…',
    errExtension: 'Wybierz plik z rozszerzeniem .json.',
    errTooLarge: 'Plik jest za duży. Maksymalny dopuszczalny rozmiar to 5 MB.',
    errNoFile: 'Najpierw wybierz prawidłowy plik JSON z szablonami.',
    errEmpty: 'Wybrany plik JSON jest pusty.',
    errInvalidJson: 'Plik nie zawiera poprawnego formatu JSON.',
    errInvalidStructure: 'Nieprawidłowa struktura pliku szablonów.',
    errUnsupportedFormat: 'Nieobsługiwany format pliku szablonów.',
    errUnsupportedVersion: 'Nieobsługiwana wersja formatu szablonów.',
    errNoTemplates: 'Plik nie zawiera żadnych szablonów do zaimportowania.',
    errTooManyTemplates: `Plik zawiera zbyt wiele szablonów (maks. ${MAX_TEMPLATE_IMPORT_COUNT}).`,
    errInvalidTemplateData: 'Jeden z szablonów w pliku ma niekompletne dane grupy.',
    errApiFallback: 'Nie udało się zaimportować szablonów.',
  },
  english: {
    title: 'Import templates from JSON',
    subtitle: 'Upload a JSON file exported from the template gallery or a single template.',
    fileLabel: 'Templates JSON file',
    chooseFileButton: 'Choose JSON file',
    dropHint: 'or drop a .json file here (max 5 MB)',
    selectedFile: 'Selected file',
    clearFile: 'Clear selection',
    previewTitle: 'Templates to import',
    badgesWord: 'badges',
    ranksWord: 'ranks',
    itemsWord: 'items',
    stagesWord: 'stages',
    visibilityLegend: 'Visibility of imported templates',
    visPrivate: 'Save as private (only in "My templates")',
    visPreserve: 'Preserve visibility from file',
    visPublic: 'Publish immediately in public gallery',
    duplicateLegend: 'If a template with this name already exists in "My templates"',
    dupRename: 'Save as a copy with (import) suffix, e.g. "Course (import)"',
    dupSkip: 'Skip the template and do not import it again',
    cancel: 'Cancel',
    submit: 'Import templates',
    submitting: 'Importing…',
    errExtension: 'Select a file with the .json extension.',
    errTooLarge: 'File is too large. Maximum allowed size is 5 MB.',
    errNoFile: 'Select a valid JSON templates file first.',
    errEmpty: 'The selected JSON file is empty.',
    errInvalidJson: 'File does not contain valid JSON.',
    errInvalidStructure: 'Invalid templates file structure.',
    errUnsupportedFormat: 'Unsupported template file format.',
    errUnsupportedVersion: 'Unsupported template file format version.',
    errNoTemplates: 'The file does not contain any templates to import.',
    errTooManyTemplates: `The file contains too many templates (max ${MAX_TEMPLATE_IMPORT_COUNT}).`,
    errInvalidTemplateData: 'One of the templates in the file has incomplete group data.',
    errApiFallback: 'Failed to import templates.',
  },
};

function mapParseError(errorCode, t) {
  switch (errorCode) {
    case 'empty':
      return t.errEmpty;
    case 'invalidJson':
      return t.errInvalidJson;
    case 'unsupportedFormat':
      return t.errUnsupportedFormat;
    case 'unsupportedVersion':
      return t.errUnsupportedVersion;
    case 'noTemplates':
      return t.errNoTemplates;
    case 'tooManyTemplates':
      return t.errTooManyTemplates;
    case 'missingName':
    case 'missingGroupData':
    case 'missingGroupName':
    case 'invalidEntry':
      return t.errInvalidTemplateData;
    default:
      return t.errInvalidStructure;
  }
}

export default function ImportTemplatesModal({
  isOpen,
  onClose,
  onImported,
  defaultVisibilityMode = 'private',
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const t = TEXTS[LANGUAGE] ?? TEXTS.polish;
  const fileInputId = useId();
  const formHeadingId = useId();
  const fileInputRef = useRef(null);

  const [fileName, setFileName] = useState('');
  const [parsedPayload, setParsedPayload] = useState(null);
  const [visibilityMode, setVisibilityMode] = useState(defaultVisibilityMode);
  const [duplicateStrategy, setDuplicateStrategy] = useState('rename');
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setFileName('');
      setParsedPayload(null);
      setVisibilityMode(defaultVisibilityMode);
      setDuplicateStrategy('rename');
      setIsDragging(false);
      setIsSubmitting(false);
      setErrorMessage('');
    }
  }, [isOpen, defaultVisibilityMode]);

  const clearSelection = () => {
    setFileName('');
    setParsedPayload(null);
    setErrorMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const processFile = async (file) => {
    if (!file) {
      return;
    }

    setErrorMessage('');

    const lowerName = String(file.name ?? '').toLowerCase();
    if (!lowerName.endsWith('.json')) {
      setParsedPayload(null);
      setFileName('');
      setErrorMessage(t.errExtension);
      return;
    }

    if (typeof file.size === 'number' && file.size > MAX_TEMPLATE_JSON_FILE_BYTES) {
      setParsedPayload(null);
      setFileName('');
      setErrorMessage(t.errTooLarge);
      return;
    }

    try {
      const content = await file.text();
      const parsed = parseTemplateImportJson(content);
      if (!parsed.ok) {
        setParsedPayload(null);
        setFileName('');
        setErrorMessage(mapParseError(parsed.errorCode, t));
        return;
      }

      setFileName(file.name);
      setParsedPayload(parsed.payload);
    } catch {
      setParsedPayload(null);
      setFileName('');
      setErrorMessage(t.errInvalidJson);
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    void processFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    void processFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!parsedPayload) {
      setErrorMessage(t.errNoFile);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    const response = await importGroupTemplatesJson({
      format: parsedPayload.format,
      formatVersion: parsedPayload.formatVersion,
      templates: parsedPayload.templates,
      visibilityMode,
      duplicateStrategy,
    });

    setIsSubmitting(false);

    if (!response.ok || !response.result) {
      setErrorMessage(response.error || t.errApiFallback);
      return;
    }

    onImported?.(response.result);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t.title}
      subtitle={t.subtitle}
      size="md"
      showFooter={false}
      className="import-templates-modal"
    >
      <form className="import-templates-modal__form" aria-labelledby={formHeadingId} onSubmit={handleSubmit}>
        <span id={formHeadingId} className="import-templates-modal__visually-hidden">
          {t.title}
        </span>

        <div
          className={[
            'import-templates-modal__dropzone',
            isDragging ? 'import-templates-modal__dropzone--dragging' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            id={fileInputId}
            type="file"
            name="templateJsonFile"
            accept=".json,application/json"
            className="import-templates-modal__visually-hidden"
            onChange={handleFileChange}
          />
          <label htmlFor={fileInputId} className="maq-btn maq-btn--secondary maq-btn--md">
            {t.chooseFileButton}
          </label>
          <span className="import-templates-modal__drop-hint">{t.dropHint}</span>
        </div>

        {fileName && parsedPayload ? (
          <div className="import-templates-modal__preview">
            <div className="import-templates-modal__preview-header">
              <div className="import-templates-modal__file-meta">
                <span className="import-templates-modal__file-label">{t.selectedFile}:</span>{' '}
                <strong>{fileName}</strong>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={clearSelection}>
                {t.clearFile}
              </Button>
            </div>

            <p className="import-templates-modal__preview-title">
              {t.previewTitle} ({parsedPayload.templates.length})
            </p>
            <ul className="import-templates-modal__preview-list">
              {parsedPayload.templates.map((item, idx) => {
                const stats = getTemplateSummaryStats(item.data);
                return (
                  <li key={`${item.name}-${idx}`} className="import-templates-modal__preview-item">
                    <span className="import-templates-modal__preview-name">{item.name}</span>
                    <span className="import-templates-modal__preview-stats">
                      {stats.badges} {t.badgesWord}, {stats.ranks} {t.ranksWord}, {stats.items}{' '}
                      {t.itemsWord}, {stats.stages} {t.stagesWord}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        <fieldset className="import-templates-modal__fieldset">
          <legend className="import-templates-modal__legend">{t.visibilityLegend}</legend>
          <label className="import-templates-modal__radio-row">
            <input
              type="radio"
              name="visibilityMode"
              value="private"
              checked={visibilityMode === 'private'}
              onChange={() => setVisibilityMode('private')}
            />
            <span>{t.visPrivate}</span>
          </label>
          <label className="import-templates-modal__radio-row">
            <input
              type="radio"
              name="visibilityMode"
              value="preserve"
              checked={visibilityMode === 'preserve'}
              onChange={() => setVisibilityMode('preserve')}
            />
            <span>{t.visPreserve}</span>
          </label>
          <label className="import-templates-modal__radio-row">
            <input
              type="radio"
              name="visibilityMode"
              value="public"
              checked={visibilityMode === 'public'}
              onChange={() => setVisibilityMode('public')}
            />
            <span>{t.visPublic}</span>
          </label>
        </fieldset>

        <fieldset className="import-templates-modal__fieldset">
          <legend className="import-templates-modal__legend">{t.duplicateLegend}</legend>
          <label className="import-templates-modal__radio-row">
            <input
              type="radio"
              name="duplicateStrategy"
              value="rename"
              checked={duplicateStrategy === 'rename'}
              onChange={() => setDuplicateStrategy('rename')}
            />
            <span>{t.dupRename}</span>
          </label>
          <label className="import-templates-modal__radio-row">
            <input
              type="radio"
              name="duplicateStrategy"
              value="skip"
              checked={duplicateStrategy === 'skip'}
              onChange={() => setDuplicateStrategy('skip')}
            />
            <span>{t.dupSkip}</span>
          </label>
        </fieldset>

        {errorMessage ? (
          <p className="import-templates-modal__error" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="import-templates-modal__footer">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t.cancel}
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? t.submitting : t.submit}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
