/**
 * @file TemplateDetailsModal.jsx
 * @description Komponent okna modalnego TemplateDetailsModal z obsługą formularza i akcji użytkownika.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useEffect, useState } from 'react';
import { Button, Modal, useToast } from '../../components/ui/index.js';
import TemplateDetailPanel from '../../components/ui/TemplateDetailPanel/TemplateDetailPanel.jsx';
import TemplateListingCard from '../../components/ui/TemplateListingCard/TemplateListingCard.jsx';
import {
  exportGroupTemplatesJson,
  fetchGroupTemplateDetails,
} from '../../services/groupTemplates.api.js';
import {
  buildTemplateExportFilename,
  triggerJsonFileDownload,
} from '../../utils/templates/templateJsonFile.js';
import { getTemplateBannerUrl, getTemplateSummaryStats } from './groupSnapshotForTemplate.js';
import { READLANGUAGECOOKIE } from '../../utils/LANGUAGECOOKIE.js';
import './TemplateDetailsModal.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const MODAL_TITLE__TEXTLABEL = {
  polish: 'Szczegóły szablonu',
  english: 'Template details'
};

const CLOSE_BUTTON__TEXTLABEL = {
  polish: 'Zamknij',
  english: 'Close'
};

const EXPORT_BUTTON__TEXTLABEL = {
  polish: 'Eksportuj JSON',
  english: 'Export JSON'
};

const EXPORTING_BUTTON__TEXTLABEL = {
  polish: 'Eksportowanie…',
  english: 'Exporting…'
};

const EXPORT_ERROR__TEXTLABEL = {
  polish: 'Nie udało się wyeksportować szablonu do JSON.',
  english: 'Failed to export template to JSON.'
};

/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {import('../../services/groupTemplates.api.js').GroupTemplateListItem | null} props.template
 * @param {() => void} props.onClose
 */

// === KOMPONENT OKNA DIALOGOWEGO ===
export default function TemplateDetailsModal({ isOpen, template, onClose }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const [details, setDetails] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  let toast = { showError: () => {} };
  try {
    toast = useToast();
  } catch {
    // Allow isolated rendering without ToastProvider
  }

const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  useEffect(() => {
    if (!isOpen || !template) {
      setDetails(null);
      return undefined;
    }

    setIsLoadingDetails(true);
    fetchGroupTemplateDetails(template.id)
      .then((result) => setDetails(result))
      .finally(() => setIsLoadingDetails(false));

    return undefined;
  }, [isOpen, template]);

  const data = details?.data;

const stats = data ? getTemplateSummaryStats(data) : undefined;

  const handleExportSingle = async () => {
    if (!template?.id || isExporting) {
      return;
    }
    setIsExporting(true);
    const result = await exportGroupTemplatesJson({ ids: [template.id] });
    setIsExporting(false);

    if (!result.ok || !result.payload) {
      toast.showError(result.error || EXPORT_ERROR__TEXTLABEL[LANGUAGE]);
      return;
    }

    triggerJsonFileDownload(
      result.payload,
      buildTemplateExportFilename({ singleTemplateName: template.name }),
    );
  };

// === RENDEROWANIE OKNA MODALNEGO ===
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={MODAL_TITLE__TEXTLABEL[LANGUAGE]}
      subtitle={template?.name}
      size="xl"
      showFooter={false}
      className="template-details-modal"
    >
      <div className="template-details-modal__body">
        {template ? (
          <div className="template-details-modal__summary" aria-hidden={isLoadingDetails}>
            <TemplateListingCard
              name={template.name}
              description={template.description}
              isPublic={template.isPublic}
              createdAt={template.createdAt}
              bannerUrl={data ? getTemplateBannerUrl(data) : null}
              subjectName={data?.group?.subjectName}
              stats={stats}
            />
          </div>
        ) : null}

        <div className="template-details-modal__panel-wrap">
          <TemplateDetailPanel
            data={data}
            isLoading={isLoadingDetails}
            className="maq-template-detail-panel--fitted template-details-modal__panel"
          />
        </div>
      </div>

      <div className="template-details-modal__footer">
        {template ? (
          <Button
            type="button"
            variant="secondary"
            onClick={handleExportSingle}
            disabled={isExporting || isLoadingDetails}
          >
            {isExporting ? EXPORTING_BUTTON__TEXTLABEL[LANGUAGE] : EXPORT_BUTTON__TEXTLABEL[LANGUAGE]}
          </Button>
        ) : null}
        <Button type="button" variant="secondary" onClick={onClose}>
          {CLOSE_BUTTON__TEXTLABEL[LANGUAGE]}
        </Button>
      </div>
    </Modal>
  );
}
