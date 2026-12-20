/**
 * @file ExportTemplatesModal.jsx
 * @description Modal wyboru szablonów do eksportu jako plik JSON.
 */

import { useEffect, useId, useMemo, useState } from 'react';
import { Button, Modal, SearchBar } from '../../components/ui/index.js';
import {
  exportGroupTemplatesJson,
  filterTemplatesByName,
} from '../../services/groupTemplates.api.js';
import { READLANGUAGECOOKIE } from '../../utils/LANGUAGECOOKIE.js';
import {
  buildTemplateExportFilename,
  triggerJsonFileDownload,
} from '../../utils/templates/templateJsonFile.js';
import './ExportTemplatesModal.css';

const TEXTS = {
  polish: {
    title: 'Eksportuj szablony do JSON',
    subtitle: 'Zaznacz szablony, które chcesz zapisać w pliku JSON.',
    searchPlaceholder: 'Szukaj po nazwie…',
    searchAria: 'Szukaj szablonów do eksportu',
    selectAll: 'Zaznacz wszystkie',
    clearAll: 'Odznacz wszystkie',
    selectedCount: (selected, total) => `Wybrano: ${selected} z ${total}`,
    publicLabel: 'Publiczny',
    privateLabel: 'Prywatny',
    emptySearch: 'Brak szablonów pasujących do wyszukiwania.',
    emptyList: 'Brak szablonów do wyeksportowania.',
    errNoneSelected: 'Zaznacz co najmniej jeden szablon do wyeksportowania.',
    errEmpty: 'Brak szablonów do wyeksportowania.',
    errApiFallback: 'Nie udało się wyeksportować szablonów do JSON.',
    cancel: 'Anuluj',
    submit: (count) => (count > 0 ? `Eksportuj (${count})` : 'Eksportuj JSON'),
    submitting: 'Eksportowanie…',
  },
  english: {
    title: 'Export templates to JSON',
    subtitle: 'Select the templates you want to save to a JSON file.',
    searchPlaceholder: 'Search by name…',
    searchAria: 'Search templates to export',
    selectAll: 'Select all',
    clearAll: 'Clear all',
    selectedCount: (selected, total) => `Selected: ${selected} of ${total}`,
    publicLabel: 'Public',
    privateLabel: 'Private',
    emptySearch: 'No templates matching your search.',
    emptyList: 'No templates available to export.',
    errNoneSelected: 'Select at least one template to export.',
    errEmpty: 'No templates available to export.',
    errApiFallback: 'Failed to export templates to JSON.',
    cancel: 'Cancel',
    submit: (count) => (count > 0 ? `Export (${count})` : 'Export JSON'),
    submitting: 'Exporting…',
  },
};

export default function ExportTemplatesModal({
  isOpen,
  onClose,
  templates = [],
  scope = 'public',
  favoritesOnly = false,
  getSubtitle,
  onExported,
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const t = TEXTS[LANGUAGE] ?? TEXTS.polish;
  const formHeadingId = useId();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSelectedIds(new Set(templates.map((item) => item.id)));
      setIsExporting(false);
      setErrorMessage('');
    }
  }, [isOpen, templates]);

  const filteredTemplates = useMemo(
    () => filterTemplatesByName(templates, searchQuery),
    [templates, searchQuery],
  );

  const toggleId = (templateId) => {
    setErrorMessage('');
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(templateId)) {
        next.delete(templateId);
      } else {
        next.add(templateId);
      }
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    setErrorMessage('');
    setSelectedIds((current) => {
      const next = new Set(current);
      filteredTemplates.forEach((item) => next.add(item.id));
      return next;
    });
  };

  const handleClearFiltered = () => {
    setErrorMessage('');
    setSelectedIds((current) => {
      const next = new Set(current);
      filteredTemplates.forEach((item) => next.delete(item.id));
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const chosenTemplates = templates.filter((item) => selectedIds.has(item.id));
    if (chosenTemplates.length === 0) {
      setErrorMessage(t.errNoneSelected);
      return;
    }

    setIsExporting(true);
    setErrorMessage('');

    const exportAllInScope = chosenTemplates.length === templates.length;
    const result = await exportGroupTemplatesJson(
      exportAllInScope
        ? { scope, favoritesOnly }
        : { ids: chosenTemplates.map((item) => item.id) },
    );

    setIsExporting(false);

    if (!result.ok || !result.payload) {
      setErrorMessage(result.error || t.errApiFallback);
      return;
    }

    const exportedCount = Array.isArray(result.payload.templates)
      ? result.payload.templates.length
      : 0;
    if (exportedCount === 0) {
      setErrorMessage(t.errEmpty);
      return;
    }

    const filename =
      chosenTemplates.length === 1
        ? buildTemplateExportFilename({ singleTemplateName: chosenTemplates[0].name })
        : buildTemplateExportFilename({ scope, favoritesOnly });

    triggerJsonFileDownload(result.payload, filename);
    onExported?.(exportedCount);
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
      className="export-templates-modal"
    >
      <form
        className="export-templates-modal__form"
        aria-labelledby={formHeadingId}
        onSubmit={handleSubmit}
      >
        <span id={formHeadingId} className="export-templates-modal__visually-hidden">
          {t.title}
        </span>

        <SearchBar
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchAria}
        />

        <div className="export-templates-modal__toolbar">
          <div className="export-templates-modal__bulk-actions">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleSelectAllFiltered}
              disabled={filteredTemplates.length === 0 || isExporting}
            >
              {t.selectAll}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearFiltered}
              disabled={filteredTemplates.length === 0 || isExporting}
            >
              {t.clearAll}
            </Button>
          </div>
          <span className="export-templates-modal__counter">
            {t.selectedCount(selectedIds.size, templates.length)}
          </span>
        </div>

        {templates.length === 0 ? (
          <p className="export-templates-modal__empty">{t.emptyList}</p>
        ) : filteredTemplates.length === 0 ? (
          <p className="export-templates-modal__empty">{t.emptySearch}</p>
        ) : (
          <ul className="export-templates-modal__list">
            {filteredTemplates.map((template) => {
              const isSelected = selectedIds.has(template.id);
              const detailText = getSubtitle
                ? getSubtitle(template)
                : template.isPublic
                  ? t.publicLabel
                  : t.privateLabel;
              return (
                <li key={template.id} className="export-templates-modal__item">
                  <label
                    className={[
                      'export-templates-modal__row',
                      isSelected ? 'export-templates-modal__row--selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <input
                      type="checkbox"
                      className="export-templates-modal__checkbox"
                      checked={isSelected}
                      onChange={() => toggleId(template.id)}
                    />
                    <span className="export-templates-modal__meta">
                      <span className="export-templates-modal__name">{template.name}</span>
                      {detailText ? (
                        <span className="export-templates-modal__details">{detailText}</span>
                      ) : null}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}

        {errorMessage ? (
          <p className="export-templates-modal__error" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="export-templates-modal__footer">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isExporting}>
            {t.cancel}
          </Button>
          <Button type="submit" variant="primary" disabled={isExporting}>
            {isExporting ? t.submitting : t.submit(selectedIds.size)}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
