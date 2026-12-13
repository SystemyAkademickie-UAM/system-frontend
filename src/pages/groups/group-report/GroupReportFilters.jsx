/**
 * @file GroupReportFilters.jsx
 * @description Pasek filtrów raportu grupy: wyszukiwarka, ranga, etap, tylko z niezaliczonymi, reset.
 */

import { useId, useState } from 'react';
import { Button, Checkbox, SearchBar } from '../../../components/ui/index.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { NO_RANK_FILTER_VALUE } from './groupReportModel.js';

const SEARCHPLACEHOLDER__TEXTLABEL = {
  polish: 'Szukaj: imię, nazwisko, pseudonim, e-mail…',
  english: 'Search: name, surname, nickname, e-mail…',
};
const SEARCHARIA__TEXTLABEL = { polish: 'Szukaj uczestnika', english: 'Search participant' };
const RANKLABEL__TEXTLABEL = { polish: 'Ranga', english: 'Rank' };
const RANKALL__TEXTLABEL = { polish: 'Wszystkie rangi', english: 'All ranks' };
const RANKNONE__TEXTLABEL = { polish: 'Bez rangi', english: 'No rank' };
const STAGELABEL__TEXTLABEL = { polish: 'Etap', english: 'Stage' };
const STAGEALL__TEXTLABEL = { polish: 'Wszystkie etapy', english: 'All stages' };
const ONLYINCOMPLETE__TEXTLABEL = { polish: 'Tylko z niezaliczonymi', english: 'Only with incomplete activities' };
const RESET__TEXTLABEL = { polish: 'Resetuj filtry', english: 'Reset filters' };
const FILTERSARIA__TEXTLABEL = { polish: 'Filtry raportu', english: 'Report filters' };

/**
 * @param {{
 *   filters: { query: string, rankId: string, stageId: string, onlyIncomplete: boolean },
 *   onChange: (patch: Partial<{ query: string, rankId: string, stageId: string, onlyIncomplete: boolean }>) => void,
 *   onReset: () => void,
 *   ranks: Array<{ id: number, name: string }>,
 *   stages: Array<{ id: number, name: string }>,
 * }} props
 */
export default function GroupReportFilters({ filters, onChange, onReset, ranks, stages }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const rankSelectId = useId();
  const stageSelectId = useId();

  return (
    <div className="group-report__filters group-report__no-print" role="search" aria-label={FILTERSARIA__TEXTLABEL[LANGUAGE]}>
      <SearchBar
        className="group-report__search"
        value={filters.query}
        onChange={(event) => onChange({ query: event.target.value })}
        placeholder={SEARCHPLACEHOLDER__TEXTLABEL[LANGUAGE]}
        aria-label={SEARCHARIA__TEXTLABEL[LANGUAGE]}
      />

      <div className="group-report__field">
        <label className="group-report__label" htmlFor={rankSelectId}>{RANKLABEL__TEXTLABEL[LANGUAGE]}</label>
        <select
          id={rankSelectId}
          className="group-report__select"
          value={filters.rankId}
          onChange={(event) => onChange({ rankId: event.target.value })}
        >
          <option value="">{RANKALL__TEXTLABEL[LANGUAGE]}</option>
          {ranks.map((rank) => (
            <option key={rank.id} value={String(rank.id)}>{rank.name}</option>
          ))}
          <option value={NO_RANK_FILTER_VALUE}>{RANKNONE__TEXTLABEL[LANGUAGE]}</option>
        </select>
      </div>

      <div className="group-report__field">
        <label className="group-report__label" htmlFor={stageSelectId}>{STAGELABEL__TEXTLABEL[LANGUAGE]}</label>
        <select
          id={stageSelectId}
          className="group-report__select"
          value={filters.stageId}
          onChange={(event) => onChange({ stageId: event.target.value })}
        >
          <option value="">{STAGEALL__TEXTLABEL[LANGUAGE]}</option>
          {stages.map((stage) => (
            <option key={stage.id} value={String(stage.id)}>{stage.name}</option>
          ))}
        </select>
      </div>

      <Checkbox
        id="group-report-only-incomplete"
        checked={filters.onlyIncomplete}
        onChange={(checked) => onChange({ onlyIncomplete: checked })}
        label={ONLYINCOMPLETE__TEXTLABEL[LANGUAGE]}
      />

      <Button type="button" variant="ghost" size="md" onClick={onReset}>
        {RESET__TEXTLABEL[LANGUAGE]}
      </Button>
    </div>
  );
}
