/**
 * @file Rank.jsx
 * @description Komponent interfejsu użytkownika Rank.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useState } from 'react';
import AssetSvg from '../AssetSvg/AssetSvg.jsx';
import CurrencyDisplay from '../Currency/CurrencyDisplay.jsx';
import { DEFAULT_RANK_EMOJI, normalizeRankBadgeIcon } from '../../../utils/ranks/rankBadgeIcon.js';
import { SVG_ICONS } from '../../../constants/svgIcons.js';
import { getRankCssVars } from './rankCssVars.js';
import { RANK_THEME } from './rankTheme.js';
import { formatRankDiscountLabel, hasRankShopDiscount } from '../../../utils/ranks/rankDiscount.js';
import { READLANGUAGECOOKIE } from '../../../utils/LANGUAGECOOKIE.js';
import './Rank.css';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const STORYDESCRIPTION__TEXTLABEL = {
  polish: 'Opis fabularny',
  english: 'Story description'
};

const DIDACTICDESCRIPTION__TEXTLABEL = {
  polish: 'Opis dydaktyczny',
  english: 'Didactic description'
};

const SHOPITEMS__TEXTLABEL = {
  polish: 'Odblokowane przedmioty w sklepie',
  english: 'Unlocked shop items'
};

const NOSHOOPITEMS__TEXTLABEL = {
  polish: 'Brak dodatkowych odblokowanych przedmiotów.',
  english: 'No additional unlocked items.'
};

/**
 * Kafelek rangi (Figma: Background+VerticalBorder).
 */

// === GŁÓWNY KOMPONENT WIDOKU ===
export default function Rank({
  name,
  costAmount = 0,
  costEmoji,
  storyDescription,
  didacticDescription,
  educationalDescription,
  shopItems = [],
  discountPercent = 0,
  iconFile,
  icon,
  theme = RANK_THEME.default,
  accentColor,
  isLocked = false,
  className = '',
}) {
  const [LANGUAGE] = useState(READLANGUAGECOOKIE);

  const emoji = normalizeRankBadgeIcon(icon ?? iconFile, DEFAULT_RANK_EMOJI);
  const resolvedStoryDescription = typeof storyDescription === 'string' ? storyDescription.trim() : '';
  const rawDidactic = didacticDescription ?? educationalDescription ?? '';
  const resolvedDidacticDescription = typeof rawDidactic === 'string' ? rawDidactic.trim() : '';
  const hasDescriptions = Boolean(resolvedStoryDescription || resolvedDidacticDescription);

// === RENDEROWANIE WIDOKU ===
  return (
    <article
      className={['maq-rank', isLocked ? 'maq-rank--locked' : '', className].filter(Boolean).join(' ')}
      data-theme={theme}
      style={getRankCssVars(theme, { accentColor, isLocked })}
    >
      <header className="maq-rank__header">
        <div className="maq-rank__icon-circle">
          <span className="maq-rank__icon-emoji" aria-hidden="true">{emoji}</span>
        </div>
        <h3 className="maq-rank__name">{name}</h3>
        <span className="maq-rank__cost">
          <CurrencyDisplay amount={costAmount} symbol={costEmoji} size="md" />
        </span>
      </header>

      <div
        className={[
          'maq-rank__columns',
          hasDescriptions ? '' : 'maq-rank__columns--no-descriptions',
        ].filter(Boolean).join(' ')}
      >
        {hasDescriptions ? (
          <div className="maq-rank__descriptions">
            {resolvedStoryDescription ? (
              <section className="maq-rank__section">
                <span className="maq-rank__label">{STORYDESCRIPTION__TEXTLABEL[LANGUAGE]}</span>
                <p className="maq-rank__text"><em>{resolvedStoryDescription}</em></p>
              </section>
            ) : null}

            {resolvedDidacticDescription ? (
              <section className="maq-rank__section">
                <span className="maq-rank__label">{DIDACTICDESCRIPTION__TEXTLABEL[LANGUAGE]}</span>
                <p className="maq-rank__text">{resolvedDidacticDescription}</p>
              </section>
            ) : null}
          </div>
        ) : null}

        <section className="maq-rank__section">
          <span className="maq-rank__label">{SHOPITEMS__TEXTLABEL[LANGUAGE]}</span>
          <ul className="maq-rank__shop-list">
            {hasRankShopDiscount(discountPercent) ? (
              <li className="maq-rank__shop-item maq-rank__shop-item--discount">
                <AssetSvg
                  name={SVG_ICONS.status.checkCircle}
                  className="maq-rank__check-icon maq-rank__check-icon--discount"
                  width={11}
                  height={11}
                  alt=""
                />
                <span>{formatRankDiscountLabel(discountPercent, LANGUAGE)}</span>
              </li>
            ) : null}
            {shopItems.map((item, index) => (
              <li key={`rank-shop-item-${index}-${String(item)}`} className="maq-rank__shop-item">
                <AssetSvg
                  name={SVG_ICONS.status.checkCircle}
                  className="maq-rank__check-icon"
                  width={11}
                  height={11}
                  alt=""
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          {shopItems.length === 0 ? (
            <p className="maq-rank__text maq-rank__text--empty maq-rank__text--shop-extra">
              {NOSHOOPITEMS__TEXTLABEL[LANGUAGE]}
            </p>
          ) : null}
        </section>
      </div>
    </article>
  );
}

export { RANK_THEME, getRankThemeConfig } from './rankTheme.js';
