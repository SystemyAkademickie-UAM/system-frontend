/**
 * @file GroupReportPrintShop.jsx
 * @description Sekcja „Sklep” wydruku raportu grupy: podsumowanie, tabela przedmiotów i (opcjonalnie) dziennik zakupów.
 * Gdy raport sklepu się nie wczytał, drukowana jest jednolinijkowa informacja zamiast cichego braku sekcji.
 */

import { useState } from 'react';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { formatReportDateTime, reportLocale } from './groupReportModel.js';

const TITLE__TEXTLABEL = { polish: 'Sklep', english: 'Shop' };
const UNAVAILABLE__TEXTLABEL = {
  polish: 'Raport sklepu nie został wczytany, dlatego ta sekcja jest niedostępna w wydruku.',
  english: 'The shop report could not be loaded, so this section is not available in the print.',
};
const STILLLOADING__TEXTLABEL = {
  polish: 'Raport sklepu jest jeszcze wczytywany — ta sekcja nie jest dostępna w wydruku.',
  english: 'The shop report is still loading — this section is not available in the print.',
};
const TOTALSARIA__TEXTLABEL = { polish: 'Podsumowanie sklepu', english: 'Shop summary' };
const TOTALPURCHASES__TEXTLABEL = { polish: 'Zakupy', english: 'Purchases' };
const TOTALUSES__TEXTLABEL = { polish: 'Użycia', english: 'Uses' };
const TOTALREVENUE__TEXTLABEL = { polish: 'Wydana waluta', english: 'Currency spent' };
const TOTALBUYERS__TEXTLABEL = { polish: 'Kupujący', english: 'Buyers' };
const TOTALLISTED__TEXTLABEL = { polish: 'Przedmioty w sklepie', english: 'Listed items' };
const TOTALNEVERBOUGHT__TEXTLABEL = { polish: 'Nigdy niekupione', english: 'Never bought' };
const ITEMSTITLE__TEXTLABEL = { polish: 'Przedmioty', english: 'Items' };
const LOGTITLE__TEXTLABEL = { polish: 'Dziennik zakupów', english: 'Purchase log' };
const COLUMNITEM__TEXTLABEL = { polish: 'Przedmiot', english: 'Item' };
const COLUMNPRICE__TEXTLABEL = { polish: 'Cena', english: 'Price' };
const COLUMNSTOCK__TEXTLABEL = { polish: 'Zapas', english: 'Stock' };
const COLUMNPURCHASED__TEXTLABEL = { polish: 'Kupione', english: 'Purchased' };
const COLUMNUSED__TEXTLABEL = { polish: 'Użyte', english: 'Used' };
const COLUMNOWNED__TEXTLABEL = { polish: 'Posiadane teraz', english: 'Owned now' };
const COLUMNREVENUE__TEXTLABEL = { polish: 'Przychód', english: 'Revenue' };
const COLUMNBUYERS__TEXTLABEL = { polish: 'Kupujący', english: 'Buyers' };
const COLUMNLASTPURCHASE__TEXTLABEL = { polish: 'Ostatni zakup', english: 'Last purchase' };
const COLUMNDATE__TEXTLABEL = { polish: 'Data', english: 'Date' };
const COLUMNPARTICIPANT__TEXTLABEL = { polish: 'Uczestnik', english: 'Participant' };
const NOTLISTED__TEXTLABEL = { polish: 'nie na liście', english: 'not listed' };
const EXTRALIFE__TEXTLABEL = { polish: 'dodatkowe życie', english: 'extra life' };
const UNLIMITEDSTOCK__TEXTLABEL = { polish: 'bez limitu', english: 'unlimited' };
const MINPRICE__TEXTLABEL = { polish: 'min.', english: 'min.' };
const NOITEMS__TEXTLABEL = { polish: 'Brak przedmiotów w raporcie sklepu.', english: 'No items in the shop report.' };
const NOPURCHASES__TEXTLABEL = { polish: 'Brak zakupów w dzienniku.', english: 'No purchases in the log.' };
const EMPTYVALUE = '—';

/** Column widths in percent. */
const ITEM_COLUMN_WIDTHS_PERCENT = [22, 14, 9, 9, 8, 9, 10, 8, 11];
const LOG_COLUMN_WIDTHS_PERCENT = [22, 30, 30, 18];

function Colgroup({ widths }) {
  return (
    <colgroup>
      {widths.map((width, index) => <col key={index} style={{ width: `${width}%` }} />)}
    </colgroup>
  );
}

/**
 * @param {{
 *   shop: { report: object | null, isLoading: boolean, error: string },
 *   showPurchaseLog: boolean,
 *   currencyName: string,
 * }} props
 */
export default function GroupReportPrintShop({ shop, showPurchaseLog, currencyName }) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const numberFormat = new Intl.NumberFormat(reportLocale(LANGUAGE));
  const money = (amount) => `${numberFormat.format(amount ?? 0)} ${currencyName}`.trim();

  const heading = <h2 id="group-report-print-shop">{TITLE__TEXTLABEL[LANGUAGE]}</h2>;

  if (!shop.report) {
    return (
      <section className="group-report-print__section" aria-labelledby="group-report-print-shop">
        {heading}
        <p data-testid="print-shop-notice">
          {shop.error ? UNAVAILABLE__TEXTLABEL[LANGUAGE] : STILLLOADING__TEXTLABEL[LANGUAGE]}
        </p>
      </section>
    );
  }

  const { totals, items, purchases } = shop.report;
  const totalCards = [
    { key: 'purchases', label: TOTALPURCHASES__TEXTLABEL[LANGUAGE], value: numberFormat.format(totals.purchases) },
    { key: 'uses', label: TOTALUSES__TEXTLABEL[LANGUAGE], value: numberFormat.format(totals.uses) },
    { key: 'revenue', label: TOTALREVENUE__TEXTLABEL[LANGUAGE], value: money(totals.revenue) },
    { key: 'buyers', label: TOTALBUYERS__TEXTLABEL[LANGUAGE], value: numberFormat.format(totals.distinctBuyers) },
    { key: 'listed', label: TOTALLISTED__TEXTLABEL[LANGUAGE], value: numberFormat.format(totals.itemsListed) },
    { key: 'never', label: TOTALNEVERBOUGHT__TEXTLABEL[LANGUAGE], value: numberFormat.format(totals.itemsNeverBought) },
  ];

  return (
    <section className="group-report-print__section" aria-labelledby="group-report-print-shop">
      {heading}
      <ul className="group-report-print__kpis" aria-label={TOTALSARIA__TEXTLABEL[LANGUAGE]}>
        {totalCards.map((card) => (
          <li key={card.key} className="group-report-print__kpi" data-testid={`print-shop-total-${card.key}`}>
            <span className="group-report-print__kpi-label">{card.label}</span>
            <strong className="group-report-print__kpi-value">{card.value}</strong>
          </li>
        ))}
      </ul>

      <h3>{ITEMSTITLE__TEXTLABEL[LANGUAGE]}</h3>
      {items.length === 0 ? (
        <p>{NOITEMS__TEXTLABEL[LANGUAGE]}</p>
      ) : (
        <table className="group-report-print__table">
          <Colgroup widths={ITEM_COLUMN_WIDTHS_PERCENT} />
          <thead>
            <tr>
              <th scope="col">{COLUMNITEM__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNPRICE__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNSTOCK__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNPURCHASED__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNUSED__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNOWNED__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNREVENUE__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNBUYERS__TEXTLABEL[LANGUAGE]}</th>
              <th scope="col">{COLUMNLASTPURCHASE__TEXTLABEL[LANGUAGE]}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={`${item.itemId ?? 'unlisted'}-${index}`}>
                <th scope="row">
                  {item.name}
                  {item.isExtraLife ? <span className="group-report-print__muted"> ({EXTRALIFE__TEXTLABEL[LANGUAGE]})</span> : null}
                  {item.listed ? null : <span className="group-report-print__muted"> ({NOTLISTED__TEXTLABEL[LANGUAGE]})</span>}
                </th>
                <td>
                  {item.basePrice === null ? EMPTYVALUE : money(item.basePrice)}
                  {item.minPrice === null ? null : (
                    <span className="group-report-print__muted"> ({MINPRICE__TEXTLABEL[LANGUAGE]} {numberFormat.format(item.minPrice)})</span>
                  )}
                </td>
                <td>{item.stockQuantity === null ? UNLIMITEDSTOCK__TEXTLABEL[LANGUAGE] : numberFormat.format(item.stockQuantity)}</td>
                <td>{numberFormat.format(item.purchasedCount)}</td>
                <td>{numberFormat.format(item.usedCount)}</td>
                <td>{numberFormat.format(item.ownedNow)}</td>
                <td>{money(item.revenue)}</td>
                <td>{numberFormat.format(item.buyers)}</td>
                <td>{formatReportDateTime(item.lastPurchaseAt, LANGUAGE) || EMPTYVALUE}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showPurchaseLog && purchases ? (
        <>
          <h3>{LOGTITLE__TEXTLABEL[LANGUAGE]}</h3>
          {purchases.length === 0 ? (
            <p>{NOPURCHASES__TEXTLABEL[LANGUAGE]}</p>
          ) : (
            <table className="group-report-print__table">
              <Colgroup widths={LOG_COLUMN_WIDTHS_PERCENT} />
              <thead>
                <tr>
                  <th scope="col">{COLUMNDATE__TEXTLABEL[LANGUAGE]}</th>
                  <th scope="col">{COLUMNPARTICIPANT__TEXTLABEL[LANGUAGE]}</th>
                  <th scope="col">{COLUMNITEM__TEXTLABEL[LANGUAGE]}</th>
                  <th scope="col">{COLUMNPRICE__TEXTLABEL[LANGUAGE]}</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((entry, index) => (
                  <tr key={`${entry.at}-${entry.accountId ?? 'x'}-${index}`}>
                    <td>{formatReportDateTime(entry.at, LANGUAGE)}</td>
                    <th scope="row">{entry.student}</th>
                    <td>{entry.itemName}</td>
                    <td>{money(entry.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      ) : null}
    </section>
  );
}
