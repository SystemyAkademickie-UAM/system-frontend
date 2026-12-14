/**
 * @file GroupReportShopTab.jsx
 * @description Zakładka „Sklep” raportu grupy: podsumowanie, tabela przedmiotów i opcjonalny dziennik zakupów.
 */

import { useState } from 'react';
import { Button, Checkbox, CurrencyDisplay, LoadingSpinner } from '../../../components/ui/index.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import { REPORT_TYPE } from '../../../utils/reportFilename.js';
import ReportDownloadControl from './ReportDownloadControl.jsx';
import { HTTP_FORBIDDEN_STATUS } from './groupReportConstants.js';
import { formatReportDateTime, reportLocale } from './groupReportModel.js';

const TOTALPURCHASES__TEXTLABEL = { polish: 'Zakupy', english: 'Purchases' };
const TOTALUSES__TEXTLABEL = { polish: 'Użycia', english: 'Uses' };
const TOTALREVENUE__TEXTLABEL = { polish: 'Wydana waluta', english: 'Currency spent' };
const TOTALBUYERS__TEXTLABEL = { polish: 'Kupujący', english: 'Buyers' };
const TOTALLISTED__TEXTLABEL = { polish: 'Przedmioty w sklepie', english: 'Listed items' };
const TOTALNEVERBOUGHT__TEXTLABEL = { polish: 'Nigdy niekupione', english: 'Never bought' };
const TOTALSARIA__TEXTLABEL = { polish: 'Podsumowanie sklepu', english: 'Shop summary' };
const SHOWLOG__TEXTLABEL = { polish: 'Pokaż dziennik zakupów', english: 'Show purchase log' };
const SHOPREPORT__TEXTLABEL = { polish: 'Raport sklepu', english: 'Shop report' };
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
const LOADING__TEXTLABEL = { polish: 'Wczytywanie raportu sklepu…', english: 'Loading shop report…' };
const RETRY__TEXTLABEL = { polish: 'Spróbuj ponownie', english: 'Retry' };
const ERRORFALLBACK__TEXTLABEL = { polish: 'Nie udało się pobrać raportu sklepu.', english: 'Failed to load the shop report.' };
const FORBIDDEN__TEXTLABEL = { polish: 'Brak uprawnień do raportu sklepu tej grupy.', english: 'You do not have access to this group shop report.' };
const EMPTYVALUE = '—';

/**
 * @param {{
 *   shop: { report: object | null, isLoading: boolean, error: string, httpStatus: number, load: () => void },
 *   currencyEmoji: string,
 *   groupId: string,
 *   groupName: string,
 *   showPurchaseLog: boolean,
 *   onShowPurchaseLogChange: (checked: boolean) => void,
 * }} props
 */
export default function GroupReportShopTab({
  shop,
  currencyEmoji,
  groupId,
  groupName,
  showPurchaseLog,
  onShowPurchaseLogChange,
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);
  const numberFormat = new Intl.NumberFormat(reportLocale(LANGUAGE));
  const money = (amount) => (
    <CurrencyDisplay amount={numberFormat.format(amount ?? 0)} symbol={currencyEmoji || undefined} size="sm" />
  );

  if (!shop.report && shop.error) {
    const message = shop.httpStatus === HTTP_FORBIDDEN_STATUS
      ? FORBIDDEN__TEXTLABEL[LANGUAGE]
      : (shop.error || ERRORFALLBACK__TEXTLABEL[LANGUAGE]);
    return (
      <div className="group-stats__error-box" role="alert">
        <p className="group-stats__error-text">{message}</p>
        <Button type="button" variant="secondary" size="md" onClick={shop.load}>{RETRY__TEXTLABEL[LANGUAGE]}</Button>
      </div>
    );
  }

  if (!shop.report) {
    return (
      <div className="group-stats__state-box" role="status">
        <LoadingSpinner size="md" />
        <p className="group-stats__state-text">{LOADING__TEXTLABEL[LANGUAGE]}</p>
      </div>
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
    <div className="group-report__shop">
      {shop.error ? (
        <div className="group-stats__error-box" role="alert">
          <p className="group-stats__error-text">{shop.error}</p>
          <Button type="button" variant="secondary" size="md" onClick={shop.load}>{RETRY__TEXTLABEL[LANGUAGE]}</Button>
        </div>
      ) : null}

      <section className="group-stats__kpi-grid" aria-label={TOTALSARIA__TEXTLABEL[LANGUAGE]}>
        {totalCards.map((card) => (
          <article key={card.key} className="group-stats__kpi-card" data-testid={`shop-total-${card.key}`}>
            <span className="group-stats__kpi-label">{card.label}</span>
            <strong className="group-stats__kpi-value">{card.value}</strong>
          </article>
        ))}
      </section>

      <div className="group-report__shop-actions group-report__no-print">
        <Checkbox
          id="group-report-shop-log"
          checked={showPurchaseLog}
          onChange={onShowPurchaseLogChange}
          label={SHOWLOG__TEXTLABEL[LANGUAGE]}
        />
        <ReportDownloadControl
          groupId={groupId}
          type={REPORT_TYPE.shop}
          reportLabel={SHOPREPORT__TEXTLABEL[LANGUAGE]}
          params={{ detail: showPurchaseLog }}
          nameHints={{ groupName }}
        />
      </div>

      <h2 className="group-report__section-title">{ITEMSTITLE__TEXTLABEL[LANGUAGE]}</h2>
      {items.length === 0 ? (
        <p className="group-report__empty">{NOITEMS__TEXTLABEL[LANGUAGE]}</p>
      ) : (
        <div className="group-report__table-scroll">
          <table className="group-report__plain-table">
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
                    {item.isExtraLife ? <span className="group-report__tag">{EXTRALIFE__TEXTLABEL[LANGUAGE]}</span> : null}
                    {item.listed ? null : <span className="group-report__tag group-report__tag--muted">{NOTLISTED__TEXTLABEL[LANGUAGE]}</span>}
                  </th>
                  <td>
                    {item.basePrice === null ? EMPTYVALUE : money(item.basePrice)}
                    {item.minPrice === null ? null : (
                      <span className="group-report__muted"> ({MINPRICE__TEXTLABEL[LANGUAGE]} {numberFormat.format(item.minPrice)})</span>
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
        </div>
      )}

      {showPurchaseLog ? (
        <>
          <h2 className="group-report__section-title">{LOGTITLE__TEXTLABEL[LANGUAGE]}</h2>
          {!purchases ? (
            <div className="group-stats__state-box" role="status">
              <LoadingSpinner size="sm" />
              <p className="group-stats__state-text">{LOADING__TEXTLABEL[LANGUAGE]}</p>
            </div>
          ) : purchases.length === 0 ? (
            <p className="group-report__empty">{NOPURCHASES__TEXTLABEL[LANGUAGE]}</p>
          ) : (
            <div className="group-report__table-scroll">
              <table className="group-report__plain-table">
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
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
