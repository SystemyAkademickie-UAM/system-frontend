/**
 * @file BannerQuotaNotice.jsx
 * @description Notice shown after a banner upload was refused because the organization is out of
 * disk space: suggests the gallery and color banners, which use no disk space.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { Button } from '../../../../components/ui/index.js';
import { formatMegabytesNumber } from '../../../../utils/storage/formatStorageSize.js';

// === STAŁE I ETYKIETY JĘZYKOWE ===
const BANNERQUOTA__TEXTLABEL = {
  polish: 'Brak miejsca w przestrzeni dyskowej organizacji (zajęte {used} z {quota} MB). Wybierz gotowy baner z galerii albo kolor — nie zajmują miejsca na dysku.',
  english: 'Your organization is out of disk space ({used} of {quota} MB used). Choose a preset banner from the gallery or a color — they use no disk space.',
};

const CHOOSEGALLERY__TEXTLABEL = {
  polish: 'Wybierz z galerii',
  english: 'Choose from gallery',
};

const CHOOSECOLOR__TEXTLABEL = {
  polish: 'Wybierz kolor',
  english: 'Choose a color',
};

// === GŁÓWNY KOMPONENT WIDOKU ===
/**
 * @param {Object} props
 * @param {'polish' | 'english'} props.language
 * @param {{ quotaBytes?: number, usedBytes?: number }} props.quota numbers from the 413 response
 * @param {() => void} props.onChooseGallery
 * @param {() => void} props.onChooseColor
 */
export default function BannerQuotaNotice({ language, quota, onChooseGallery, onChooseColor }) {
  const message = BANNERQUOTA__TEXTLABEL[language]
    .replace('{used}', formatMegabytesNumber(quota.usedBytes ?? 0, language))
    .replace('{quota}', formatMegabytesNumber(quota.quotaBytes ?? 0, language));

  return (
    <div className="group-banner-picker__quota-notice" role="alert" data-testid="banner-quota-notice">
      <p className="group-banner-picker__error">{message}</p>
      <div className="group-banner-picker__quota-actions">
        <Button type="button" variant="secondary" size="sm" onClick={onChooseGallery}>
          {CHOOSEGALLERY__TEXTLABEL[language]}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={onChooseColor}>
          {CHOOSECOLOR__TEXTLABEL[language]}
        </Button>
      </div>
    </div>
  );
}
