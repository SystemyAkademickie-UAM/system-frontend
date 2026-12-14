/**
 * @file Modal.jsx
 * @description Komponent okna modalnego Modal z obsługą formularza i akcji użytkownika.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useCallback, useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import Button from '../Button/Button.jsx';
import AssetSvg from '../AssetSvg/AssetSvg.jsx';
import { SVG_ICONS } from '../../../constants/svgIcons.js';
import './Modal.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
/**
 * Wyśrodkowany modal z przyciemnionym, rozmytym tłem.
 *
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {() => void} props.onClose — zamknięcie (krzyżyk, tło, Escape)
 * @param {string} [props.title]
 * @param {string} [props.subtitle]
 * @param {import('react').ReactNode} props.children
 * @param {() => void} [props.onConfirm]
 * @param {string} [props.confirmLabel='Zapisz']
 * @param {'primary' | 'danger'} [props.confirmVariant='primary']
 * @param {boolean} [props.showFooter=true]
 * @param {boolean} [props.confirmDisabled=false]
 * @param {'sm' | 'md' | 'lg' | 'xl'} [props.size='md']
 * @param {string} [props.className]
 * @param {boolean} [props.dismissible=true] — false keeps the dialog open (no backdrop, Escape, or close button)
 */

/** Open modals, topmost last: only the topmost one reacts to Escape/Enter (nested dialogs). */
const openModalStack = [];

// === KOMPONENT OKNA DIALOGOWEGO ===
export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  onConfirm,
  confirmLabel = 'Zapisz',
  confirmVariant = 'primary',
  showFooter = true,
  confirmDisabled = false,
  size = 'md',
  className = '',
  dismissible = true,
}) {
  const modalKey = useId();
  const titleId = useId();

const subtitleId = useId();

  const handleKeyDown = useCallback((event) => {
    if (openModalStack[openModalStack.length - 1] !== modalKey) {
      return;
    }

    if (event.key === 'Escape') {
      if (dismissible) {
        onClose();
      }
      return;
    }

    if (event.key !== 'Enter' || event.defaultPrevented) {
      return;
    }

    if (!onConfirm || confirmDisabled || !showFooter) {
      return;
    }

    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (target.tagName === 'TEXTAREA') {
      return;
    }

    if (target.tagName === 'SELECT') {
      return;
    }

    if (target.isContentEditable) {
      return;
    }

    if (target instanceof HTMLInputElement) {
      const inputType = target.type;
      if (inputType === 'checkbox' || inputType === 'radio' || inputType === 'file' || inputType === 'button') {
        return;
      }
    }

    if (target.tagName === 'BUTTON' || target.tagName === 'A') {
      return;
    }

    if (target.closest('[data-modal-enter-ignore]')) {
      return;
    }

    event.preventDefault();
    onConfirm();
  }, [confirmDisabled, dismissible, modalKey, onClose, onConfirm, showFooter]);

  useEffect(() => {
    if (!isOpen) return undefined;

    openModalStack.push(modalKey);
    document.body.style.overflow = 'hidden';

    return () => {
      openModalStack.splice(openModalStack.indexOf(modalKey), 1);
      document.body.style.overflow = openModalStack.length > 0 ? 'hidden' : '';
    };
  }, [isOpen, modalKey]);

  useEffect(() => {
    if (!isOpen) return undefined;

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleKeyDown]);

  if (!isOpen) {
    return null;
  }

// === RENDEROWANIE OKNA MODALNEGO ===
  return createPortal(
    <div className={['maq-modal', className].filter(Boolean).join(' ')}>
      <div
        className="maq-modal__backdrop"
        onClick={dismissible ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        className={['maq-modal__dialog', `maq-modal__dialog--${size}`].join(' ')}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={subtitle ? subtitleId : undefined}
      >
        <header className="maq-modal__header">
          <div>
            {title ? (
              <h2 id={titleId} className="maq-modal__title">
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p id={subtitleId} className="maq-modal__subtitle">
                {subtitle}
              </p>
            ) : null}
          </div>
          {dismissible ? (
            <button
              type="button"
              className="maq-modal__close"
              onClick={onClose}
              aria-label="Zamknij"
            >
              <AssetSvg name={SVG_ICONS.controls.close} className="maq-modal__close-icon" width={24} height={24} alt="" />
            </button>
          ) : null}
        </header>

        <div className="maq-modal__body">
          {children}
        </div>

        {showFooter && onConfirm ? (
          <footer className="maq-modal__footer">
            <Button variant={confirmVariant} size="md" onClick={onConfirm} disabled={confirmDisabled}>
              {confirmLabel}
            </Button>
          </footer>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
