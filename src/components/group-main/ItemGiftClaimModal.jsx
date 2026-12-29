/**
 * @file ItemGiftClaimModal.jsx
 * @description Modal odbioru prezentu wyświetlanego osobie studiującej po wejściu do grupy.
 */

import { useCallback, useEffect, useState } from 'react';
import { Button, Modal, useToast } from '../ui/index.js';
import { getApiBaseUrl } from '../../constants/api.constants.js';
import { claimItemGift, fetchPendingItemGifts } from '../../services/itemGifts.api.js';
import { notifyGroupContentChanged } from '../../utils/groupContentInvalidation.js';
import { READLANGUAGECOOKIE } from '../../utils/LANGUAGECOOKIE.js';
import './ItemGiftClaimModal.css';

const TEXTS = {
  polish: {
    wrappedTitle: 'Masz prezent!',
    openedTitle: 'Otrzymano przedmiot',
    fromLabel: 'Od',
    openButton: 'Otwórz prezent',
    claimButton: 'Odbierz do ekwipunku',
    claiming: 'Odbieranie…',
    laterButton: 'Później',
    quantityPrefix: 'Ilość:',
    messageLabel: 'Wiadomość od osoby prowadzącej',
    claimedToast: (name, qty) =>
      qty > 1
        ? `Odebrano prezent: ${name} (×${qty}). Dodano do ekwipunku.`
        : `Odebrano prezent: ${name}. Dodano do ekwipunku.`,
    claimError: 'Nie udało się odebrać prezentu.',
    ribbonLabel: 'MAQ',
  },
  english: {
    wrappedTitle: 'You have a gift!',
    openedTitle: 'Item received',
    fromLabel: 'From',
    openButton: 'Open gift',
    claimButton: 'Claim to inventory',
    claiming: 'Claiming…',
    laterButton: 'Later',
    quantityPrefix: 'Quantity:',
    messageLabel: 'Message from instructor',
    claimedToast: (name, qty) =>
      qty > 1
        ? `Gift claimed: ${name} (×${qty}). Added to inventory.`
        : `Gift claimed: ${name}. Added to inventory.`,
    claimError: 'Failed to claim gift.',
    ribbonLabel: 'MAQ',
  },
};

function buildDriveImageUrl(imageRef) {
  if (!imageRef) {
    return null;
  }
  const base = getApiBaseUrl();
  if (!base) {
    return null;
  }
  return `${base.replace(/\/+$/, '')}/drive/${encodeURIComponent(String(imageRef))}`;
}

export default function ItemGiftClaimModal({ groupId, enabled = true }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const t = TEXTS[LANGUAGE] ?? TEXTS.polish;
  const { showSuccess } = useToast();

  const [pendingGifts, setPendingGifts] = useState([]);
  const [totalInitial, setTotalInitial] = useState(0);
  const [isOpened, setIsOpened] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!enabled || !groupId) {
      setPendingGifts([]);
      setTotalInitial(0);
      setIsOpened(false);
      setDismissed(false);
      return undefined;
    }

    let cancelled = false;
    setDismissed(false);
    setIsOpened(false);
    setErrorMessage('');

    fetchPendingItemGifts(groupId).then((res) => {
      if (cancelled || !res.ok) {
        return;
      }
      const list = Array.isArray(res.gifts) ? res.gifts : [];
      setPendingGifts(list);
      setTotalInitial(list.length);
    });

    return () => {
      cancelled = true;
    };
  }, [groupId, enabled]);

  const activeGift = pendingGifts[0] ?? null;
  const isOpen = enabled && !dismissed && Boolean(activeGift);

  const handleClaim = useCallback(async () => {
    if (!activeGift || !groupId) {
      return;
    }
    setIsClaiming(true);
    setErrorMessage('');

    const result = await claimItemGift(groupId, activeGift.id);
    setIsClaiming(false);

    if (!result.ok) {
      setErrorMessage(result.error || t.claimError);
      return;
    }

    showSuccess(t.claimedToast(activeGift.itemName, activeGift.quantity));
    notifyGroupContentChanged(groupId);
    setIsOpened(false);
    setPendingGifts((current) => current.slice(1));
  }, [activeGift, groupId, showSuccess, t]);

  if (!isOpen || !activeGift) {
    return null;
  }

  const giftIndex = Math.max(1, totalInitial - pendingGifts.length + 1);
  const imageUrl = buildDriveImageUrl(activeGift.itemImageRef);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setDismissed(true)}
      title={isOpened ? t.openedTitle : t.wrappedTitle}
      size="sm"
      showFooter={false}
      className="item-gift-claim-modal"
    >
      <div className="item-gift-claim-modal__body">
        {totalInitial > 1 ? (
          <span className="item-gift-claim-modal__counter">
            {giftIndex} / {totalInitial}
          </span>
        ) : null}

        {!isOpened ? (
          <>
            <div className="item-gift-claim-modal__box" aria-hidden="true">
              <span className="item-gift-claim-modal__ribbon-v" />
              <span className="item-gift-claim-modal__ribbon-h" />
              <span className="item-gift-claim-modal__bow">{t.ribbonLabel}</span>
            </div>
            <p className="item-gift-claim-modal__from">
              {t.fromLabel}: <strong>{activeGift.senderDisplayName}</strong>
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button type="button" variant="secondary" onClick={() => setDismissed(true)}>
                {t.laterButton}
              </Button>
              <Button type="button" variant="primary" onClick={() => setIsOpened(true)}>
                {t.openButton}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="item-gift-claim-modal__reveal">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={activeGift.itemName}
                  className="item-gift-claim-modal__item-img"
                />
              ) : null}
              <h3 className="item-gift-claim-modal__item-name">{activeGift.itemName}</h3>
              <span className="item-gift-claim-modal__qty">
                {t.quantityPrefix} ×{activeGift.quantity}
              </span>
              {activeGift.itemDescription ? (
                <p className="item-gift-claim-modal__desc">{activeGift.itemDescription}</p>
              ) : null}
              {activeGift.message ? (
                <blockquote className="item-gift-claim-modal__message" aria-label={t.messageLabel}>
                  {activeGift.message}
                </blockquote>
              ) : null}
            </div>

            {errorMessage ? (
              <p className="item-gift-claim-modal__error" role="alert">
                {errorMessage}
              </p>
            ) : null}

            <Button
              type="button"
              variant="primary"
              onClick={handleClaim}
              disabled={isClaiming}
            >
              {isClaiming ? t.claiming : t.claimButton}
            </Button>
          </>
        )}
      </div>
    </Modal>
  );
}
