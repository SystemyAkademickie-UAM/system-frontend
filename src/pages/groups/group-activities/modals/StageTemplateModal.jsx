/**
 * @file StageTemplateModal.jsx
 * @description Pop-up pobierania i wgrywania szablonu CSV zaliczeń dla etapu z podsumowaniem różnic.
 */

import { useEffect, useRef, useState } from 'react';
import { AssetSvg, Button, LoadingSpinner, Modal } from '../../../../components/ui/index.js';
import { SVG_ICONS } from '../../../../constants/svgIcons.js';
import {
  applyStageTemplateCsv,
  downloadStageTemplateCsv,
  previewStageTemplateCsv,
} from '../../../../services/stageTemplate.api.js';
import './StageTemplateModal.css';

/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {string | number} props.groupId
 * @param {{ id: number, name: string } | null} props.stage
 * @param {() => void} props.onClose
 * @param {(summary: object) => void} [props.onApplied]
 */
export default function StageTemplateModal({
  isOpen,
  groupId,
  stage,
  onClose,
  onApplied,
}) {
  const fileInputRef = useRef(null);
  const [downloading, setDownloading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [csvContent, setCsvContent] = useState('');
  const [preview, setPreview] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setSelectedFileName('');
    setCsvContent('');
    setPreview(null);
    setErrorMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [isOpen, stage?.id]);

  const handleDownload = async () => {
    if (!groupId || !stage?.id) {
      return;
    }
    setErrorMessage('');
    setDownloading(true);
    const result = await downloadStageTemplateCsv(groupId, stage.id, stage.name);
    setDownloading(false);
    if (!result.ok) {
      setErrorMessage(result.error || 'Nie udało się pobrać szablonu CSV.');
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !groupId || !stage?.id) {
      return;
    }
    setErrorMessage('');
    setPreview(null);
    setSelectedFileName(file.name);
    setAnalyzing(true);

    try {
      const text = await file.text();
      setCsvContent(text);
      const result = await previewStageTemplateCsv(groupId, stage.id, text);
      if (!result.ok || !result.data) {
        setErrorMessage(result.error || 'Nie udało się przeanalizować pliku CSV.');
      } else {
        setPreview(result.data);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Nie udało się odczytać pliku CSV.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApply = async (createMissingActivities) => {
    if (!groupId || !stage?.id || !csvContent) {
      return;
    }
    setErrorMessage('');
    setApplying(true);
    const result = await applyStageTemplateCsv(groupId, stage.id, csvContent, createMissingActivities);
    setApplying(false);
    if (!result.ok || !result.data) {
      setErrorMessage(result.error || 'Nie udało się wgrać zaliczeń z szablonu.');
      return;
    }
    onApplied?.(result.data);
    onClose();
  };

  const addedActivities = preview?.addedActivities ?? [];
  const missingActivities = preview?.missingActivities ?? [];
  const unmatchedStudents = preview?.unmatchedStudents ?? [];
  const duplicateActivities = preview?.duplicateActivitiesInFile ?? [];
  const grantsPreview = preview?.grantsPreview ?? [];
  const hasNewActivities = addedActivities.length > 0;
  const totalWithNew = (preview?.totalNewGrantsExisting ?? 0) + (preview?.totalNewGrantsNewActivities ?? 0);
  const canApplyWithoutNew = (preview?.totalNewGrantsExisting ?? 0) > 0;
  const canApplyWithNew = hasNewActivities || totalWithNew > 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Szablon CSV etapu"
      subtitle={stage ? `Etap: ${stage.name}` : undefined}
      size="lg"
      showFooter={false}
      dismissible={!applying}
    >
      <div className="stage-template-modal">
        {errorMessage ? (
          <div className="stage-template-modal__error" role="alert">
            {errorMessage}
          </div>
        ) : null}

        <section className="stage-template-modal__section">
          <h3 className="stage-template-modal__heading">1. Pobierz szablon</h3>
          <p className="stage-template-modal__desc">
            Plik CSV rozdzielany średnikiem (<code>;</code>) z pierwszą kolumną <code>nazwy aktywności</code> i uczestnikami w formacie <code>Imię Nazwisko (ksywka)</code>. Wpisz <code>1</code> na skrzyżowaniu, aby zaliczyć aktywność. Wgrywanie działa wyłącznie addytywnie — puste komórki nie cofają już zaliczonych zadań.
          </p>
          <div>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleDownload}
              disabled={downloading || applying}
            >
              <AssetSvg name={SVG_ICONS.actions.download} width={16} height={16} alt="" />
              <span>{downloading ? 'Pobieranie...' : 'Pobierz szablon'}</span>
            </Button>
          </div>
        </section>

        <section className="stage-template-modal__section">
          <h3 className="stage-template-modal__heading">2. Wgraj szablon</h3>
          <div className="stage-template-modal__upload-row">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="stage-template-modal__file-input"
              onChange={handleFileChange}
              disabled={analyzing || applying}
              aria-label="Wybierz plik CSV szablonu"
            />
            {selectedFileName ? (
              <span className="stage-template-modal__file-name">{selectedFileName}</span>
            ) : null}
          </div>

          {analyzing ? (
            <div className="stage-template-modal__loading" role="status">
              <LoadingSpinner size="sm" />
              <span>Analizowanie pliku CSV...</span>
            </div>
          ) : null}

          {preview ? (
            <div className="stage-template-modal__summary">
              <div className="stage-template-modal__stats">
                <div className="stage-template-modal__stat">
                  <span className="stage-template-modal__stat-label">Dopasowane aktywności</span>
                  <strong className="stage-template-modal__stat-value">{preview.matchedActivities?.length ?? 0}</strong>
                </div>
                <div className="stage-template-modal__stat">
                  <span className="stage-template-modal__stat-label">Nowe aktywności w pliku</span>
                  <strong className="stage-template-modal__stat-value">{addedActivities.length}</strong>
                </div>
                <div className="stage-template-modal__stat">
                  <span className="stage-template-modal__stat-label">Brakujące w pliku</span>
                  <strong className="stage-template-modal__stat-value">{missingActivities.length}</strong>
                </div>
                <div className="stage-template-modal__stat">
                  <span className="stage-template-modal__stat-label">Nowe zaliczenia (istniejące)</span>
                  <strong className="stage-template-modal__stat-value">{preview.totalNewGrantsExisting ?? 0}</strong>
                </div>
                {hasNewActivities ? (
                  <div className="stage-template-modal__stat">
                    <span className="stage-template-modal__stat-label">Nowe zaliczenia (nowe akt.)</span>
                    <strong className="stage-template-modal__stat-value">{preview.totalNewGrantsNewActivities ?? 0}</strong>
                  </div>
                ) : null}
                <div className="stage-template-modal__stat">
                  <span className="stage-template-modal__stat-label">Już zaliczone (pominięte)</span>
                  <strong className="stage-template-modal__stat-value">{preview.alreadyCompletedCount ?? 0}</strong>
                </div>
              </div>

              {addedActivities.length > 0 ? (
                <div className="stage-template-modal__diff-box stage-template-modal__diff-box--added">
                  <h4 className="stage-template-modal__diff-title">Nowe aktywności znalezione w pliku</h4>
                  <ul className="stage-template-modal__list">
                    {addedActivities.map((act) => (
                      <li key={act.name}>
                        <strong>{act.name}</strong> ({act.newGrantsCount} zaznaczonych osób; przy utworzeniu domyślna nagroda to 0 waluty)
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {missingActivities.length > 0 ? (
                <div className="stage-template-modal__diff-box">
                  <h4 className="stage-template-modal__diff-title">Aktywności z etapu nieobecne w pliku (zostaną bez zmian)</h4>
                  <ul className="stage-template-modal__list">
                    {missingActivities.map((act) => (
                      <li key={act.activityId}>{act.name}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {unmatchedStudents.length > 0 ? (
                <div className="stage-template-modal__diff-box stage-template-modal__diff-box--warn">
                  <h4 className="stage-template-modal__diff-title">Nierozpoznane kolumny uczestników (zostaną pominięte)</h4>
                  <ul className="stage-template-modal__list">
                    {unmatchedStudents.map((label) => (
                      <li key={label}>{label}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {duplicateActivities.length > 0 ? (
                <div className="stage-template-modal__diff-box stage-template-modal__diff-box--warn">
                  <h4 className="stage-template-modal__diff-title">Zduplikowane wiersze aktywności w pliku (pominięto powtórzenia)</h4>
                  <ul className="stage-template-modal__list">
                    {duplicateActivities.map((name, idx) => (
                      <li key={`${name}-${idx}`}>{name}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {grantsPreview.length > 0 ? (
                <div className="stage-template-modal__preview-wrap">
                  <h4 className="stage-template-modal__diff-title">Podgląd zaliczeń do dodania</h4>
                  <div className="stage-template-modal__table-scroll">
                    <table className="stage-template-modal__table">
                      <thead>
                        <tr>
                          <th scope="col">Aktywność</th>
                          <th scope="col">Uczestnik</th>
                        </tr>
                      </thead>
                      <tbody>
                        {grantsPreview.map((row, idx) => (
                          <tr key={`${row.studentAccountId}-${row.activityName}-${idx}`}>
                            <td>
                              {row.activityName}
                              {row.isNewActivity ? <span className="stage-template-modal__new-tag">Nowa</span> : null}
                            </td>
                            <td>{row.studentLabel}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <p className="stage-template-modal__desc">
                  Brak nowych zaliczeń do przyznania dla dopasowanych aktywności.
                </p>
              )}

              <div className="stage-template-modal__footer">
                <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={applying}>
                  Anuluj
                </Button>
                {hasNewActivities ? (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      onClick={() => handleApply(false)}
                      disabled={applying || !canApplyWithoutNew}
                    >
                      {applying ? 'Zapisywanie...' : 'Zatwierdź bez tworzenia nowych aktywności'}
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      onClick={() => handleApply(true)}
                      disabled={applying || !canApplyWithNew}
                    >
                      {applying ? 'Zapisywanie...' : 'Zatwierdź i utwórz nowe aktywności'}
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={() => handleApply(false)}
                    disabled={applying || !canApplyWithoutNew}
                  >
                    {applying ? 'Zapisywanie...' : 'Zatwierdź i zalicz aktywności'}
                  </Button>
                )}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </Modal>
  );
}
