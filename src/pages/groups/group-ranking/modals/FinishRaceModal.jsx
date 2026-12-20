/**
 * @file FinishRaceModal.jsx
 * @description Okno wyboru sposobu ręcznego zakończenia wyścigu (z nagrodami lub bez).
 */

import { Button, Modal } from '../../../../components/ui/index.js';

/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {object | null} props.race
 * @param {boolean} [props.submitting=false]
 * @param {() => void} props.onClose
 * @param {(awardRewards: boolean) => void} props.onConfirm
 */
export default function FinishRaceModal({
  isOpen,
  race,
  submitting = false,
  onClose,
  onConfirm,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Zakończ wyścig"
      subtitle={race ? `Wyścig: ${race.title}` : undefined}
      size="sm"
      showFooter={false}
      dismissible={!submitting}
    >
      <div className="ranking-finish-modal">
        <p className="ranking-finish-modal__text">
          Wybierz sposób zakończenia aktywnego wyścigu. Po zakończeniu tabela wyników zostanie zapisana w historii.
        </p>

        <div className="ranking-finish-modal__options">
          <div className="ranking-finish-modal__option">
            <h3 className="ranking-finish-modal__option-title">Zakończ z nagrodami</h3>
            <p className="ranking-finish-modal__option-desc">
              System przyzna zdefiniowane nagrody aktualnym liderom ({race?.winnerCount === 3 ? 'miejsca 1-3' : '1. miejsce'}).
            </p>
            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={submitting}
              onClick={() => onConfirm(true)}
            >
              {submitting ? 'Przetwarzanie...' : 'Zakończ z nagrodami'}
            </Button>
          </div>

          <div className="ranking-finish-modal__option">
            <h3 className="ranking-finish-modal__option-title">Zakończ bez przydzielania nagród</h3>
            <p className="ranking-finish-modal__option-desc">
              Wyścig trafi do historii bez dodawania waluty i przedmiotów uczestnikom.
            </p>
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={submitting}
              onClick={() => onConfirm(false)}
            >
              {submitting ? 'Przetwarzanie...' : 'Zakończ bez przydzielania nagród'}
            </Button>
          </div>
        </div>

        <div className="ranking-finish-modal__cancel">
          <Button type="button" variant="secondary" size="sm" disabled={submitting} onClick={onClose}>
            Anuluj
          </Button>
        </div>
      </div>
    </Modal>
  );
}
