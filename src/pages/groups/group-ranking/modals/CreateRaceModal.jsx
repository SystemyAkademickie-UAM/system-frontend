/**
 * @file CreateRaceModal.jsx
 * @description Okno tworzenia i edycji wyścigu rankingowego podzielone na sekcje: kryteria, nagrody, harmonogram.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Checkbox,
  CurrencyIcon,
  Modal,
  TextField,
} from '../../../../components/ui/index.js';
import {
  fromLocalDateTimeInput,
  isTimeRaceCriterion,
  RANKING_TARGET_OPTIONS,
  RANKING_TIME_RACE_OPTIONS,
  toLocalDateTimeInput,
} from '../rankingHelpers.js';

function createEmptyRewardPlace(place) {
  return {
    place,
    currencyEnabled: false,
    currencyAmount: '',
    itemsEnabled: false,
    items: [],
  };
}

function buildInitialRewards(race) {
  const byPlace = new Map((race?.rewards ?? []).map((r) => [r.place, r]));
  return [1, 2, 3].map((place) => {
    const existing = byPlace.get(place);
    if (!existing) {
      return createEmptyRewardPlace(place);
    }
    const items = (existing.items ?? [])
      .filter((item) => item.itemId != null)
      .map((item) => ({
        key: `${place}-${item.itemId}-${Math.random().toString(36).slice(2, 7)}`,
        itemId: String(item.itemId),
        quantity: String(item.quantity ?? 1),
      }));
    return {
      place,
      currencyEnabled: (existing.currencyAmount ?? 0) > 0,
      currencyAmount: (existing.currencyAmount ?? 0) > 0 ? String(existing.currencyAmount) : '',
      itemsEnabled: items.length > 0,
      items,
    };
  });
}

/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {object | null} [props.editingRace=null]
 * @param {Array<{ id: number, name: string, requiredPoints: number }>} props.ranks
 * @param {Array<{ id: number, name: string, isPublished: boolean, isExtraLife: boolean }>} props.items
 * @param {string | null | undefined} [props.currencySymbol]
 * @param {string | null | undefined} [props.currencyName]
 * @param {boolean} [props.loadingOptions=false]
 * @param {boolean} [props.submitting=false]
 * @param {() => void} props.onClose
 * @param {(payload: Record<string, unknown>) => Promise<string | null>} props.onSubmit
 */
export default function CreateRaceModal({
  isOpen,
  editingRace = null,
  ranks = [],
  items = [],
  currencySymbol,
  currencyName,
  loadingOptions = false,
  submitting = false,
  onClose,
  onSubmit,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [criterionType, setCriterionType] = useState('currency_target');
  const [targetValue, setTargetValue] = useState('');
  const [targetRankId, setTargetRankId] = useState('');
  const [winnerCount, setWinnerCount] = useState(1);
  const [scheduledStartAt, setScheduledStartAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [rewards, setRewards] = useState(() => [1, 2, 3].map(createEmptyRewardPlace));
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setFormError('');
    if (editingRace) {
      setTitle(editingRace.title ?? '');
      setDescription(editingRace.description ?? '');
      setCriterionType(editingRace.criterionType ?? 'currency_target');
      setTargetValue(editingRace.targetValue != null ? String(editingRace.targetValue) : '');
      setTargetRankId(editingRace.targetRankId != null ? String(editingRace.targetRankId) : '');
      setWinnerCount(editingRace.winnerCount === 3 ? 3 : 1);
      setScheduledStartAt(toLocalDateTimeInput(editingRace.scheduledStartAt));
      setEndsAt(toLocalDateTimeInput(editingRace.endsAt));
      setRewards(buildInitialRewards(editingRace));
    } else {
      setTitle('');
      setDescription('');
      setCriterionType('currency_target');
      setTargetValue('');
      setTargetRankId(ranks[0] ? String(ranks[0].id) : '');
      setWinnerCount(1);
      setScheduledStartAt('');
      setEndsAt('');
      setRewards([1, 2, 3].map(createEmptyRewardPlace));
    }
  }, [isOpen, editingRace]);

  useEffect(() => {
    if (isOpen && criterionType === 'rank_target' && !targetRankId && ranks.length > 0) {
      setTargetRankId(String(ranks[0].id));
    }
  }, [isOpen, criterionType, targetRankId, ranks]);

  const isTimeRace = isTimeRaceCriterion(criterionType);
  const activePlaces = useMemo(() => (winnerCount === 3 ? [1, 2, 3] : [1]), [winnerCount]);

  const updateRewardPlace = (place, updater) => {
    setRewards((prev) => prev.map((entry) => (entry.place === place ? updater(entry) : entry)));
  };

  const addItemRow = (place) => {
    const defaultItemId = items[0] ? String(items[0].id) : '';
    updateRewardPlace(place, (entry) => ({
      ...entry,
      itemsEnabled: true,
      items: [
        ...entry.items,
        {
          key: `${place}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          itemId: defaultItemId,
          quantity: '1',
        },
      ],
    }));
  };

  const removeItemRow = (place, key) => {
    updateRewardPlace(place, (entry) => {
      const nextItems = entry.items.filter((row) => row.key !== key);
      return {
        ...entry,
        items: nextItems,
      };
    });
  };

  const updateItemRow = (place, key, patch) => {
    updateRewardPlace(place, (entry) => ({
      ...entry,
      items: entry.items.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    }));
  };

  const handleConfirm = async () => {
    setFormError('');
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Podaj nazwę wyścigu.');
      return;
    }

    let resolvedTargetValue = null;
    let resolvedTargetRankId = null;
    if (
      criterionType === 'currency_target'
      || criterionType === 'badges_target'
      || criterionType === 'activities_target'
    ) {
      const parsed = Number.parseInt(targetValue, 10);
      if (!Number.isFinite(parsed) || parsed < 1) {
        setFormError('Podaj dodatnią liczbę docelową dla wybranego kryterium.');
        return;
      }
      resolvedTargetValue = parsed;
    } else if (criterionType === 'rank_target') {
      const parsedRankId = Number.parseInt(targetRankId, 10);
      if (!Number.isFinite(parsedRankId) || parsedRankId < 1) {
        setFormError('Wybierz docelową rangę z grupy.');
        return;
      }
      resolvedTargetRankId = parsedRankId;
    }

    const startIso = fromLocalDateTimeInput(scheduledStartAt);
    const endIso = fromLocalDateTimeInput(endsAt);

    if (isTimeRace && !endIso) {
      setFormError('Wyścig z czasem wymaga podania daty zakończenia.');
      return;
    }
    if (endIso && new Date(endIso).getTime() <= Date.now()) {
      setFormError('Data zakończenia wyścigu musi być w przyszłości.');
      return;
    }
    if (startIso && endIso && new Date(endIso).getTime() <= new Date(startIso).getTime()) {
      setFormError('Data zakończenia musi być późniejsza niż data startu.');
      return;
    }

    const builtRewards = [];
    for (const place of activePlaces) {
      const entry = rewards.find((r) => r.place === place) ?? createEmptyRewardPlace(place);
      let currencyAmount = 0;
      if (entry.currencyEnabled) {
        const parsedAmount = Number.parseInt(entry.currencyAmount, 10);
        if (!Number.isFinite(parsedAmount) || parsedAmount < 1) {
          setFormError(`Podaj dodatnią kwotę waluty dla miejsca ${place}.`);
          return;
        }
        currencyAmount = parsedAmount;
      }

      const itemPayload = [];
      if (entry.itemsEnabled) {
        if (entry.items.length === 0) {
          setFormError(`Dodaj przynajmniej jeden przedmiot dla miejsca ${place} lub odznacz opcję przedmiotów.`);
          return;
        }
        for (const itemRow of entry.items) {
          const itemId = Number.parseInt(itemRow.itemId, 10);
          const qty = Number.parseInt(itemRow.quantity, 10);
          if (!Number.isFinite(itemId) || itemId < 1) {
            setFormError(`Wybierz przedmiot dla miejsca ${place}.`);
            return;
          }
          if (!Number.isFinite(qty) || qty < 1) {
            setFormError(`Podaj poprawną ilość przedmiotu dla miejsca ${place}.`);
            return;
          }
          itemPayload.push({ itemId, quantity: qty });
        }
      }

      builtRewards.push({
        place,
        currencyAmount,
        items: itemPayload,
      });
    }

    const payload = {
      title: trimmedTitle,
      description: description.trim() || null,
      criterionType,
      targetValue: resolvedTargetValue,
      targetRankId: resolvedTargetRankId,
      winnerCount,
      scheduledStartAt: startIso,
      endsAt: endIso,
      rewards: builtRewards,
    };

    const serverError = await onSubmit(payload);
    if (serverError) {
      setFormError(serverError);
    }
  };

  const renderCriterionControl = (optionValue) => {
    if (criterionType !== optionValue) {
      return null;
    }

    switch (optionValue) {
      case 'currency_target':
        return (
          <div className="ranking-form__inline-control">
            <label className="ranking-form__inline-label" htmlFor="race-target-currency">
              Wymagana łączna kwota{currencyName ? ` (${currencyName})` : ''}:
            </label>
            <div className="ranking-form__currency-input">
              <input
                id="race-target-currency"
                type="number"
                min="1"
                step="1"
                className="ranking-form__input"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder="np. 500"
              />
              <CurrencyIcon symbol={currencySymbol || undefined} size="md" />
            </div>
          </div>
        );
      case 'rank_target':
        return (
          <div className="ranking-form__inline-control">
            <label className="ranking-form__inline-label" htmlFor="race-target-rank">
              Docelowa ranga w grupie:
            </label>
            {ranks.length === 0 ? (
              <span className="ranking-form__hint-error">
                Ta grupa nie ma jeszcze zdefiniowanych rang.
              </span>
            ) : (
              <select
                id="race-target-rank"
                className="ranking-form__select"
                value={targetRankId}
                onChange={(e) => setTargetRankId(e.target.value)}
              >
                {ranks.map((rank) => (
                  <option key={rank.id} value={String(rank.id)}>
                    {rank.name} ({rank.requiredPoints} pkt)
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      case 'badges_target':
        return (
          <div className="ranking-form__inline-control">
            <label className="ranking-form__inline-label" htmlFor="race-target-badges">
              Wymagana liczba odznak:
            </label>
            <input
              id="race-target-badges"
              type="number"
              min="1"
              step="1"
              className="ranking-form__input ranking-form__input--narrow"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder="np. 5"
            />
          </div>
        );
      case 'activities_target':
        return (
          <div className="ranking-form__inline-control">
            <label className="ranking-form__inline-label" htmlFor="race-target-activities">
              Wymagana liczba zaliczonych aktywności:
            </label>
            <input
              id="race-target-activities"
              type="number"
              min="1"
              step="1"
              className="ranking-form__input ranking-form__input--narrow"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder="np. 10"
            />
          </div>
        );
      case 'currency_race':
      case 'rank_race':
      case 'badges_race':
      case 'activities_race':
        return (
          <div className="ranking-form__inline-control">
            <label className="ranking-form__inline-label" htmlFor={`race-ends-at-${optionValue}`}>
              Data i godzina końca wyścigu (wymagane):
            </label>
            <input
              id={`race-ends-at-${optionValue}`}
              type="datetime-local"
              className="ranking-form__input ranking-form__input--datetime"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
            />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingRace ? 'Edytuj wyścig' : 'Utwórz nowy wyścig'}
      subtitle="Wyścig zostanie zapisany jako zaplanowany — wystartujesz go ręcznie lub ustawisz datę automatycznego startu."
      size="lg"
      confirmLabel={submitting ? 'Zapisywanie...' : (editingRace ? 'Zapisz zmiany' : 'Utwórz wyścig')}
      confirmDisabled={submitting || loadingOptions}
      onConfirm={handleConfirm}
      dismissible={!submitting}
    >
      <div className="ranking-form">
        {formError ? (
          <div className="ranking-form__error" role="alert">
            {formError}
          </div>
        ) : null}

        {/* Sekcja 1: Podstawowe informacje */}
        <fieldset className="ranking-form__section">
          <legend className="ranking-form__legend">Informacje podstawowe</legend>
          <div className="ranking-form__fields">
            <TextField
              label="Nazwa wyścigu"
              name="race-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="np. Wyścig semestralny po walutę"
              maxLength={120}
              required
            />
            <div className="ranking-form__field">
              <label className="ranking-form__label" htmlFor="race-description">
                Opis (opcjonalnie)
              </label>
              <textarea
                id="race-description"
                className="ranking-form__textarea"
                rows={2}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Dodatkowe zasady lub informacja dla osób uczestniczących"
              />
            </div>
          </div>
        </fieldset>

        {/* Sekcja 2: Kryteria wygranej */}
        <fieldset className="ranking-form__section">
          <legend className="ranking-form__legend">Kryterium wygranej</legend>

          <p className="ranking-form__group-title">Osiągnięcie celu</p>
          <div className="ranking-form__radio-list">
            {RANKING_TARGET_OPTIONS.map((option) => (
              <div
                key={option.value}
                className={`ranking-form__radio-card${criterionType === option.value ? ' ranking-form__radio-card--selected' : ''}`}
              >
                <label className="ranking-form__radio-label">
                  <input
                    type="radio"
                    name="race-criterion"
                    value={option.value}
                    checked={criterionType === option.value}
                    onChange={() => setCriterionType(option.value)}
                  />
                  <span className="ranking-form__radio-copy">
                    <span className="ranking-form__radio-name">{option.label}</span>
                    <span className="ranking-form__radio-hint">{option.hint}</span>
                  </span>
                </label>
                {renderCriterionControl(option.value)}
              </div>
            ))}
          </div>

          <p className="ranking-form__group-title">Wyścigi z czasem</p>
          <div className="ranking-form__radio-list">
            {RANKING_TIME_RACE_OPTIONS.map((option) => (
              <div
                key={option.value}
                className={`ranking-form__radio-card${criterionType === option.value ? ' ranking-form__radio-card--selected' : ''}`}
              >
                <label className="ranking-form__radio-label">
                  <input
                    type="radio"
                    name="race-criterion"
                    value={option.value}
                    checked={criterionType === option.value}
                    onChange={() => setCriterionType(option.value)}
                  />
                  <span className="ranking-form__radio-copy">
                    <span className="ranking-form__radio-name">{option.label}</span>
                    <span className="ranking-form__radio-hint">{option.hint}</span>
                  </span>
                </label>
                {renderCriterionControl(option.value)}
              </div>
            ))}
          </div>
        </fieldset>

        {/* Sekcja 3: Nagrody */}
        <fieldset className="ranking-form__section">
          <legend className="ranking-form__legend">Nagrody</legend>

          <div className="ranking-form__winner-count">
            <label className={`ranking-form__toggle-pill${winnerCount === 1 ? ' ranking-form__toggle-pill--active' : ''}`}>
              <input
                type="radio"
                name="winner-count"
                checked={winnerCount === 1}
                onChange={() => setWinnerCount(1)}
              />
              Wygrywa 1. miejsce
            </label>
            <label className={`ranking-form__toggle-pill${winnerCount === 3 ? ' ranking-form__toggle-pill--active' : ''}`}>
              <input
                type="radio"
                name="winner-count"
                checked={winnerCount === 3}
                onChange={() => setWinnerCount(3)}
              />
              Wygrywają 3 pierwsze miejsca
            </label>
          </div>

          <div className="ranking-form__places">
            {activePlaces.map((place) => {
              const entry = rewards.find((r) => r.place === place) ?? createEmptyRewardPlace(place);
              return (
                <div key={place} className="ranking-form__place-card">
                  <h4 className="ranking-form__place-title">{place}. miejsce</h4>

                  <div className="ranking-form__reward-row">
                    <Checkbox
                      checked={entry.currencyEnabled}
                      onChange={(checked) => updateRewardPlace(place, (cur) => ({
                        ...cur,
                        currencyEnabled: Boolean(checked),
                      }))}
                      label="Waluta grupy"
                    />
                    {entry.currencyEnabled ? (
                      <div className="ranking-form__currency-input">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          className="ranking-form__input ranking-form__input--narrow"
                          value={entry.currencyAmount}
                          onChange={(e) => updateRewardPlace(place, (cur) => ({
                            ...cur,
                            currencyAmount: e.target.value,
                          }))}
                          placeholder="np. 100"
                          aria-label={`Kwota waluty za miejsce ${place}`}
                        />
                        <CurrencyIcon symbol={currencySymbol || undefined} size="md" />
                      </div>
                    ) : null}
                  </div>

                  <div className="ranking-form__reward-row ranking-form__reward-row--stack">
                    <Checkbox
                      checked={entry.itemsEnabled}
                      onChange={(checked) => {
                        const isChecked = Boolean(checked);
                        updateRewardPlace(place, (cur) => ({
                          ...cur,
                          itemsEnabled: isChecked,
                          items: isChecked && cur.items.length === 0 && items.length > 0
                            ? [{
                              key: `${place}-${Date.now()}`,
                              itemId: String(items[0].id),
                              quantity: '1',
                            }]
                            : cur.items,
                        }));
                      }}
                      label="Przedmioty z grupy (także nieopublikowane w sklepie)"
                    />

                    {entry.itemsEnabled ? (
                      items.length === 0 ? (
                        <span className="ranking-form__hint-error">
                          Ta grupa nie ma jeszcze żadnych zdefiniowanych przedmiotów.
                        </span>
                      ) : (
                        <div className="ranking-form__items-list">
                          {entry.items.map((itemRow) => (
                            <div key={itemRow.key} className="ranking-form__item-row">
                              <select
                                className="ranking-form__select"
                                value={itemRow.itemId}
                                onChange={(e) => updateItemRow(place, itemRow.key, { itemId: e.target.value })}
                                aria-label={`Przedmiot za miejsce ${place}`}
                              >
                                {items.map((item) => (
                                  <option key={item.id} value={String(item.id)}>
                                    {item.name}
                                    {!item.isPublished ? ' (ukryty w sklepie)' : ''}
                                    {item.isExtraLife ? ' (dodatkowe życie)' : ''}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                min="1"
                                max="100"
                                step="1"
                                className="ranking-form__input ranking-form__input--qty"
                                value={itemRow.quantity}
                                onChange={(e) => updateItemRow(place, itemRow.key, { quantity: e.target.value })}
                                aria-label={`Ilość przedmiotu za miejsce ${place}`}
                              />
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => removeItemRow(place, itemRow.key)}
                              >
                                Usuń
                              </Button>
                            </div>
                          ))}
                          <div>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => addItemRow(place)}
                            >
                              Dodaj kolejny przedmiot
                            </Button>
                          </div>
                        </div>
                      )
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </fieldset>

        {/* Sekcja 4: Harmonogram */}
        <fieldset className="ranking-form__section">
          <legend className="ranking-form__legend">Harmonogram</legend>
          <div className="ranking-form__schedule-grid">
            <div className="ranking-form__field">
              <label className="ranking-form__label" htmlFor="race-scheduled-start">
                Automatyczny start (opcjonalnie)
              </label>
              <input
                id="race-scheduled-start"
                type="datetime-local"
                className="ranking-form__input"
                value={scheduledStartAt}
                onChange={(e) => setScheduledStartAt(e.target.value)}
              />
              <span className="ranking-form__help">
                Jeśli zostawisz puste, uruchomisz wyścig ręcznie przyciskiem „Wystartuj wyścig”.
              </span>
            </div>

            {!isTimeRace ? (
              <div className="ranking-form__field">
                <label className="ranking-form__label" htmlFor="race-optional-end">
                  Limit czasu / koniec wyścigu (opcjonalnie)
                </label>
                <input
                  id="race-optional-end"
                  type="datetime-local"
                  className="ranking-form__input"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
                <span className="ranking-form__help">
                  Po tym czasie wyścig zakończy się automatycznie i nagrodzi aktualnych liderów.
                </span>
              </div>
            ) : (
              <div className="ranking-form__field">
                <label className="ranking-form__label" htmlFor="race-required-end">
                  Zakończenie wyścigu (wymagane)
                </label>
                <input
                  id="race-required-end"
                  type="datetime-local"
                  className="ranking-form__input"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
                <span className="ranking-form__help">
                  Data zakończenia jest powiązana z wybranym wyścigiem z czasem.
                </span>
              </div>
            )}
          </div>
        </fieldset>
      </div>
    </Modal>
  );
}
