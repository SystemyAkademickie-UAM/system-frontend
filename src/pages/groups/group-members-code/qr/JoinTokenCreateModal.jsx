/**
 * @file JoinTokenCreateModal.jsx
 * @description Okno tworzenia tokenu QR: wybór ważności (24 h / 72 h / własny / bez terminu), limit użyć, etykieta.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useState } from 'react';

import { Checkbox, Modal } from '../../../../components/ui/index.js';
import {
  JOIN_TOKEN_LABEL_MAX_LENGTH,
  JOIN_TOKEN_TTL_MAX_MINUTES,
  JOIN_TOKEN_TTL_MIN_MINUTES,
} from '../../../../constants/joinToken.constants.js';
import { createJoinToken } from '../../../../services/groupJoinTokens.api.js';
import { READLANGUAGECOOKIE } from '../../../../utils/LANGUAGECOOKIE.js';
import { formatAbsoluteDateTime } from './joinTokenDisplay.js';
import {
  computeExpiryDate,
  CUSTOM_UNIT,
  LIFETIME_ERROR,
  LIFETIME_MODE,
  resolveTtlMinutes,
} from './joinTokenLifetime.js';
import './JoinTokenQrPanel.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const DEFAULT_CUSTOM_VALUE = '60';
const HTTP_CONFLICT = 409;

const TITLE__TEXTLABEL = { polish: 'Generuj kod QR', english: 'Generate QR code' };
const GENERATE__TEXTLABEL = { polish: 'Generuj', english: 'Generate' };
const VALIDITY__TEXTLABEL = { polish: 'Ważność', english: 'Validity' };
const HOURS24__TEXTLABEL = { polish: '24 godziny', english: '24 hours' };
const HOURS72__TEXTLABEL = { polish: '72 godziny', english: '72 hours' };
const CUSTOM__TEXTLABEL = { polish: 'Własny czas', english: 'Custom' };
const NEVER__TEXTLABEL = { polish: 'Bez terminu ważności', english: 'Never expires' };
const UNITMINUTES__TEXTLABEL = { polish: 'minuty', english: 'minutes' };
const UNITHOURS__TEXTLABEL = { polish: 'godziny', english: 'hours' };
const UNITDAYS__TEXTLABEL = { polish: 'dni', english: 'days' };
const CUSTOMAMOUNT__TEXTLABEL = { polish: 'Czas ważności', english: 'Lifetime' };
const CUSTOMUNIT__TEXTLABEL = { polish: 'Jednostka', english: 'Unit' };
const EXPIRESLIVE__TEXTLABEL = { polish: 'Wygaśnie: {date}', english: 'Expires: {date}' };
const NEVERWARNING__TEXTLABEL = {
  polish: 'Kod będzie działał, dopóki go nie unieważnisz. Każdy, kto go zdobędzie, będzie mógł dołączyć do grupy.',
  english: 'The code works until you revoke it. Anyone who gets it can join the group.',
};
const NEVERCONFIRM__TEXTLABEL = {
  polish: 'Rozumiem, że kod nie wygaśnie samoczynnie',
  english: 'I understand the code will not expire on its own',
};
const MAXUSES__TEXTLABEL = { polish: 'Limit użyć (opcjonalnie)', english: 'Maximum uses (optional)' };
const LABEL__TEXTLABEL = { polish: 'Etykieta (opcjonalnie)', english: 'Label (optional)' };
const TOOSHORT__TEXTLABEL = {
  polish: `Minimalny czas ważności to ${JOIN_TOKEN_TTL_MIN_MINUTES} minut.`,
  english: `The minimum lifetime is ${JOIN_TOKEN_TTL_MIN_MINUTES} minutes.`,
};
const TOOLONG__TEXTLABEL = {
  polish: 'Maksymalny czas ważności to 365 dni.',
  english: 'The maximum lifetime is 365 days.',
};
const INVALIDLIFETIME__TEXTLABEL = {
  polish: 'Podaj dodatnią, całkowitą liczbę minut.',
  english: 'Enter a positive whole number of minutes.',
};
const INVALIDMAXUSES__TEXTLABEL = {
  polish: 'Limit użyć musi być dodatnią liczbą całkowitą.',
  english: 'Maximum uses must be a positive whole number.',
};
const LIMITREACHED__TEXTLABEL = {
  polish: 'Osiągnięto limit aktywnych kodów QR dla grupy. Unieważnij któryś, aby wygenerować nowy.',
  english: 'The limit of active QR codes for this group has been reached. Revoke one to generate a new one.',
};
const CREATEFAILED__TEXTLABEL = {
  polish: 'Nie udało się wygenerować kodu QR.',
  english: 'Failed to generate the QR code.',
};

const LIFETIME_ERROR_LABELS = {
  [LIFETIME_ERROR.invalid]: INVALIDLIFETIME__TEXTLABEL,
  [LIFETIME_ERROR.tooShort]: TOOSHORT__TEXTLABEL,
  [LIFETIME_ERROR.tooLong]: TOOLONG__TEXTLABEL,
};

/**
 * @param {string} value
 * @returns {{ ok: true, maxUses: number | null } | { ok: false }}
 */
function parseMaxUses(value) {
  const trimmed = value.trim();
  if (trimmed === '') {
    return { ok: true, maxUses: null };
  }
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) && parsed > 0 ? { ok: true, maxUses: parsed } : { ok: false };
}

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {() => void} props.onClose
 * @param {string | number} props.groupId
 * @param {(token: import('../../../../services/groupJoinTokens.api.js').JoinToken) => void} props.onCreated
 */
export default function JoinTokenCreateModal({ isOpen, onClose, groupId, onCreated }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const [mode, setMode] = useState(LIFETIME_MODE.hours24);
  const [customValue, setCustomValue] = useState(DEFAULT_CUSTOM_VALUE);
  const [customUnit, setCustomUnit] = useState(CUSTOM_UNIT.minutes);
  const [neverAcknowledged, setNeverAcknowledged] = useState(false);
  const [maxUsesInput, setMaxUsesInput] = useState('');
  const [label, setLabel] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const lifetime = resolveTtlMinutes({ mode, customValue, customUnit });
  const maxUses = parseMaxUses(maxUsesInput);
  const isNeverBlocked = mode === LIFETIME_MODE.never && !neverAcknowledged;
  const canSubmit = lifetime.ok && maxUses.ok && !isNeverBlocked && !isSubmitting;
  const liveExpiry = mode === LIFETIME_MODE.custom && lifetime.ok
    ? computeExpiryDate(lifetime.ttlMinutes, Date.now())
    : null;

  const handleSubmit = async () => {
    if (!canSubmit) {
      return;
    }
    setIsSubmitting(true);
    setSubmitError('');
    const trimmedLabel = label.trim();
    const result = await createJoinToken(groupId, {
      ttlMinutes: lifetime.ttlMinutes,
      maxUses: maxUses.maxUses,
      ...(trimmedLabel ? { label: trimmedLabel } : {}),
    });
    setIsSubmitting(false);
    if (!result.ok || !result.token) {
      setSubmitError(result.status === HTTP_CONFLICT
        ? LIMITREACHED__TEXTLABEL[LANGUAGE]
        : (result.error || CREATEFAILED__TEXTLABEL[LANGUAGE]));
      return;
    }
    onCreated(result.token);
  };

  const radioOption = (value, optionLabel) => (
    <label className="join-qr-form__radio">
      <input
        type="radio"
        name="join-token-lifetime"
        value={value}
        checked={mode === value}
        onChange={() => setMode(value)}
      />
      <span>{optionLabel[LANGUAGE]}</span>
    </label>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={TITLE__TEXTLABEL[LANGUAGE]}
      confirmLabel={GENERATE__TEXTLABEL[LANGUAGE]}
      onConfirm={handleSubmit}
      confirmDisabled={!canSubmit}
      className="join-qr-modal join-qr-modal--create"
    >
      <div className="join-qr-form">
        <fieldset className="join-qr-form__fieldset">
          <legend className="join-qr-form__label">{VALIDITY__TEXTLABEL[LANGUAGE]}</legend>
          {radioOption(LIFETIME_MODE.hours24, HOURS24__TEXTLABEL)}
          {radioOption(LIFETIME_MODE.hours72, HOURS72__TEXTLABEL)}
          {radioOption(LIFETIME_MODE.custom, CUSTOM__TEXTLABEL)}
          {radioOption(LIFETIME_MODE.never, NEVER__TEXTLABEL)}
        </fieldset>

        {mode === LIFETIME_MODE.custom ? (
          <div className="join-qr-form__custom">
            <div className="join-qr-form__custom-row">
              <input
                type="number"
                className="join-qr-form__input"
                aria-label={CUSTOMAMOUNT__TEXTLABEL[LANGUAGE]}
                value={customValue}
                min={1}
                max={JOIN_TOKEN_TTL_MAX_MINUTES}
                onChange={(event) => setCustomValue(event.target.value)}
              />
              <select
                className="join-qr-form__input"
                aria-label={CUSTOMUNIT__TEXTLABEL[LANGUAGE]}
                value={customUnit}
                onChange={(event) => setCustomUnit(event.target.value)}
              >
                <option value={CUSTOM_UNIT.minutes}>{UNITMINUTES__TEXTLABEL[LANGUAGE]}</option>
                <option value={CUSTOM_UNIT.hours}>{UNITHOURS__TEXTLABEL[LANGUAGE]}</option>
                <option value={CUSTOM_UNIT.days}>{UNITDAYS__TEXTLABEL[LANGUAGE]}</option>
              </select>
            </div>
            {liveExpiry ? (
              <p className="join-qr-form__hint" data-testid="join-qr-live-expiry">
                {EXPIRESLIVE__TEXTLABEL[LANGUAGE].replace('{date}', formatAbsoluteDateTime(liveExpiry, LANGUAGE))}
              </p>
            ) : (
              <p className="join-qr-form__error" role="alert">
                {LIFETIME_ERROR_LABELS[lifetime.error]?.[LANGUAGE]}
              </p>
            )}
          </div>
        ) : null}

        {mode === LIFETIME_MODE.never ? (
          <div className="join-qr-form__warning" role="alert">
            <p>{NEVERWARNING__TEXTLABEL[LANGUAGE]}</p>
            <Checkbox
              id="join-token-never-ack"
              checked={neverAcknowledged}
              onChange={setNeverAcknowledged}
              label={NEVERCONFIRM__TEXTLABEL[LANGUAGE]}
            />
          </div>
        ) : null}

        <label className="join-qr-form__field">
          <span className="join-qr-form__label">{MAXUSES__TEXTLABEL[LANGUAGE]}</span>
          <input
            type="number"
            className="join-qr-form__input"
            min={1}
            value={maxUsesInput}
            onChange={(event) => setMaxUsesInput(event.target.value)}
          />
          {maxUses.ok ? null : (
            <span className="join-qr-form__error" role="alert">{INVALIDMAXUSES__TEXTLABEL[LANGUAGE]}</span>
          )}
        </label>

        <label className="join-qr-form__field">
          <span className="join-qr-form__label">{LABEL__TEXTLABEL[LANGUAGE]}</span>
          <input
            type="text"
            className="join-qr-form__input"
            maxLength={JOIN_TOKEN_LABEL_MAX_LENGTH}
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
        </label>

        {submitError ? <p className="join-qr-form__error" role="alert">{submitError}</p> : null}
      </div>
    </Modal>
  );
}
