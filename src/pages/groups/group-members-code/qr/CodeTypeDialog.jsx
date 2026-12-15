/**
 * @file CodeTypeDialog.jsx
 * @description Okno wyboru rodzaju kodu do wygenerowania: zwykły kod dostępu albo kod QR (z komunikatem o osiągniętym limicie).
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useState } from 'react';

import { Button, Modal } from '../../../../components/ui/index.js';
import { READLANGUAGECOOKIE } from '../../../../utils/LANGUAGECOOKIE.js';
import { CODE_ROW_KIND } from '../groupCodeRows.js';
import './joinTokenQr.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const TITLE__TEXTLABEL = { polish: 'Jaki kod chcesz wygenerować?', english: 'Which code do you want to generate?' };
const CODETITLE__TEXTLABEL = { polish: 'Zwykły kod dostępu', english: 'Regular access code' };
const CODEDESCRIPTION__TEXTLABEL = {
  polish: 'Kod wpisywany ręcznie przez studenta.',
  english: 'A code the student types in manually.',
};
const QRTITLE__TEXTLABEL = { polish: 'Kod QR', english: 'QR code' };
const QRDESCRIPTION__TEXTLABEL = {
  polish: 'Student skanuje kod, loguje się i potwierdza dołączenie do grupy.',
  english: 'A student scans the code, signs in and confirms joining the group.',
};
const CANCEL__TEXTLABEL = { polish: 'Anuluj', english: 'Cancel' };

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {() => void} props.onClose
 * @param {(kind: 'code' | 'qr') => void} props.onSelect - wybrany rodzaj; zamknięcie okna i otwarcie właściwego okna tworzenia robi wywołujący
 * @param {string} props.codeLimitMessage - niepusty = limit zwykłych kodów osiągnięty (opcja wyłączona, tekst pod opisem)
 * @param {string} props.qrLimitMessage - niepusty = limit aktywnych kodów QR osiągnięty
 */
export default function CodeTypeDialog({ isOpen, onClose, onSelect, codeLimitMessage, qrLimitMessage }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);

  const options = [
    {
      kind: CODE_ROW_KIND.code,
      title: CODETITLE__TEXTLABEL[LANGUAGE],
      description: CODEDESCRIPTION__TEXTLABEL[LANGUAGE],
      limitMessage: codeLimitMessage,
    },
    {
      kind: CODE_ROW_KIND.qr,
      title: QRTITLE__TEXTLABEL[LANGUAGE],
      description: QRDESCRIPTION__TEXTLABEL[LANGUAGE],
      limitMessage: qrLimitMessage,
    },
  ];
  const firstEnabledKind = options.find((option) => !option.limitMessage)?.kind;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={TITLE__TEXTLABEL[LANGUAGE]}
      showFooter={false}
      size="sm"
      className="join-qr-modal"
    >
      <div className="join-qr-type">
        {options.map((option) => (
          <button
            key={option.kind}
            type="button"
            className="join-qr-type__option"
            disabled={Boolean(option.limitMessage)}
            autoFocus={option.kind === firstEnabledKind}
            onClick={() => onSelect(option.kind)}
          >
            <span className="join-qr-type__title">{option.title}</span>
            <span className="join-qr-type__description">{option.description}</span>
            {option.limitMessage ? <span className="join-qr-type__limit">{option.limitMessage}</span> : null}
          </button>
        ))}
        <Button variant="text" className="join-qr-type__cancel" onClick={onClose}>
          {CANCEL__TEXTLABEL[LANGUAGE]}
        </Button>
      </div>
    </Modal>
  );
}
