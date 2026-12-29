/**
 * @file MemberGiftItemModal.jsx
 * @description Modal wysyłania prezentu (przedmiotu z opcjonalną wiadomością) do osoby studiującej.
 */

import { useEffect, useId, useMemo, useState } from 'react';
import { Button, LoadingSpinner, Modal } from '../../../../components/ui/index.js';
import { fetchGroupShopItems } from '../../../../services/shop.api.js';
import { sendItemGift } from '../../../../services/itemGifts.api.js';
import { READLANGUAGECOOKIE } from '../../../../utils/LANGUAGECOOKIE.js';
import './MemberGiftItemModal.css';

const MAX_GIFT_MESSAGE_LENGTH = 500;

const TEXTS = {
  polish: {
    title: 'Sprezentuj przedmiot',
    itemLabel: 'Przedmiot do podarowania',
    quantityLabel: 'Ilość (1–99)',
    messageLabel: 'Wiadomość / dedykacja (opcjonalnie)',
    messagePlaceholder: 'Np. Świetna robota na dzisiejszym laboratorium!',
    loadingItems: 'Ładowanie przedmiotów…',
    noItems: 'Brak przedmiotów w sklepie tej grupy. Najpierw utwórz przedmiot.',
    errItemRequired: 'Wybierz przedmiot do podarowania.',
    errQuantity: 'Podaj ilość z zakresu 1–99.',
    errSend: 'Nie udało się wysłać prezentu.',
    cancel: 'Anuluj',
    submit: 'Wyślij prezent',
    submitting: 'Wysyłanie…',
  },
  english: {
    title: 'Gift an item',
    itemLabel: 'Item to gift',
    quantityLabel: 'Quantity (1–99)',
    messageLabel: 'Message / dedication (optional)',
    messagePlaceholder: 'e.g. Great work in today’s lab session!',
    loadingItems: 'Loading items…',
    noItems: 'No items in this group shop yet. Create an item first.',
    errItemRequired: 'Select an item to gift.',
    errQuantity: 'Enter a quantity between 1 and 99.',
    errSend: 'Failed to send gift.',
    cancel: 'Cancel',
    submit: 'Send gift',
    submitting: 'Sending…',
  },
};

export default function MemberGiftItemModal({
  isOpen,
  member,
  groupId,
  onClose,
  onSent,
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const t = TEXTS[LANGUAGE] ?? TEXTS.polish;
  const itemSelectId = useId();
  const quantityId = useId();
  const messageId = useId();

  const [items, setItems] = useState([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen || !groupId) {
      return undefined;
    }

    let cancelled = false;
    setIsLoadingItems(true);
    setErrorMessage('');
    setQuantity(1);
    setMessage('');

    fetchGroupShopItems(groupId).then((res) => {
      if (cancelled) return;
      setIsLoadingItems(false);
      if (!res.ok) {
        setItems([]);
        setErrorMessage(res.error || t.errSend);
        return;
      }
      const list = Array.isArray(res.items) ? res.items : [];
      setItems(list);
      setSelectedItemId(list[0]?.id ? String(list[0].id) : '');
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen, groupId, t.errSend]);

  const selectedItem = useMemo(
    () => items.find((item) => String(item.id) === String(selectedItemId)) ?? null,
    [items, selectedItemId],
  );

  if (!member) {
    return null;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    const numericItemId = Number(selectedItemId);
    const numericQuantity = Number(quantity);

    if (!Number.isInteger(numericItemId) || numericItemId < 1) {
      setErrorMessage(t.errItemRequired);
      return;
    }
    if (!Number.isInteger(numericQuantity) || numericQuantity < 1 || numericQuantity > 99) {
      setErrorMessage(t.errQuantity);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    const trimmedMessage = message.trim();
    const result = await sendItemGift(groupId, {
      studentAccountId: Number(member.accountId),
      itemId: numericItemId,
      quantity: numericQuantity,
      message: trimmedMessage.length > 0 ? trimmedMessage : null,
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error || t.errSend);
      return;
    }

    onSent?.(result.gift);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t.title}
      subtitle={member.name}
      size="md"
      showFooter={false}
      className="member-gift-modal"
    >
      <form className="member-gift-modal__form" onSubmit={handleSubmit}>
        {isLoadingItems ? (
          <LoadingSpinner size="sm" label={t.loadingItems} />
        ) : items.length === 0 ? (
          <p className="member-gift-modal__empty">{t.noItems}</p>
        ) : (
          <>
            <div className="member-gift-modal__field">
              <label htmlFor={itemSelectId} className="member-gift-modal__label">
                {t.itemLabel}
              </label>
              <select
                id={itemSelectId}
                className="member-gift-modal__select"
                value={selectedItemId}
                onChange={(event) => setSelectedItemId(event.target.value)}
              >
                {items.map((item) => (
                  <option key={item.id} value={String(item.id)}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedItem ? (
              <div className="member-gift-modal__preview">
                {selectedItem.imageUrl ? (
                  <img
                    src={selectedItem.imageUrl}
                    alt={selectedItem.name}
                    className="member-gift-modal__preview-img"
                  />
                ) : null}
                <span className="member-gift-modal__preview-name">
                  {selectedItem.name}
                </span>
              </div>
            ) : null}

            <div className="member-gift-modal__field">
              <label htmlFor={quantityId} className="member-gift-modal__label">
                {t.quantityLabel}
              </label>
              <input
                id={quantityId}
                type="number"
                min={1}
                max={99}
                className="member-gift-modal__input"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </div>

            <div className="member-gift-modal__field">
              <label htmlFor={messageId} className="member-gift-modal__label">
                {t.messageLabel}
              </label>
              <textarea
                id={messageId}
                className="member-gift-modal__textarea"
                maxLength={MAX_GIFT_MESSAGE_LENGTH}
                placeholder={t.messagePlaceholder}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              />
              <span className="member-gift-modal__counter">
                {message.length} / {MAX_GIFT_MESSAGE_LENGTH}
              </span>
            </div>
          </>
        )}

        {errorMessage ? (
          <p className="member-gift-modal__error" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="member-gift-modal__footer">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t.cancel}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting || isLoadingItems || items.length === 0}
          >
            {isSubmitting ? t.submitting : t.submit}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
