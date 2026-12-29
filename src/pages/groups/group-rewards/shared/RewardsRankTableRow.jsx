/**
 * @file RewardsRankTableRow.jsx
 * @description Główny komponent widoku strony dla obszaru RewardsRankTableRow.
 */

// === IMPORTY I ZALEŻNOŚCI ===
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Rank } from '../../../../components/ui/index.js';
import { DataTableRowActions } from '../../../../components/ui/DataTable/DataTable.jsx';
import { useRewardsTablePreview } from './useRewardsTablePreview.js';
import './rewardsTablePreview.css';

// === GŁÓWNY KOMPONENT WIDOKU ===
export default function RewardsRankTableRow({ row, rowIndex, columns, rowActions, rowColor, onRowDoubleClick }) {
  const rowRef = useRef(null);
  const { previewVisible, layout, bubbleRef, showPreview, hidePreview, handleMenuOpenChange } = useRewardsTablePreview();

  const handleMouseEnter = () => {
    showPreview(rowRef.current);
  };

  const resolvedColor = rowColor ?? row.rowColor ?? null;

const colorStyle = resolvedColor ? { '--row-color': resolvedColor } : undefined;

// === RENDEROWANIE WIDOKU ===
  return (
    <>
      <tr
        ref={rowRef}
        className={[
          'data-table__row',
          'rewards-table__row',
          resolvedColor ? 'data-table__row--colored' : '',
        ].filter(Boolean).join(' ')}
        style={colorStyle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={hidePreview}
        onDoubleClick={() => onRowDoubleClick(row)}
      >
        {columns.map((column) => (
          <td
            key={column.key}
            className={[
              'data-table__cell',
              column.cellClassName,
              column.hiddenBelow ? `data-table__cell--hide-below-${column.hiddenBelow}` : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {column.render ? column.render(row, rowIndex) : String(row[column.key] ?? '')}
          </td>
        ))}
        {rowActions ? (
          <td className="data-table__cell data-table__cell--actions">
            <DataTableRowActions
              row={row}
              rowActions={rowActions}
              onMenuOpenChange={handleMenuOpenChange}
            />
          </td>
        ) : null}
      </tr>

      {previewVisible
        ? createPortal(
          <div
            ref={bubbleRef}
            className="rewards-table-preview rewards-table-preview--rank"
            style={{
              visibility: layout ? 'visible' : 'hidden',
              left: layout ? `${layout.left}px` : 0,
              top: layout ? `${layout.top}px` : 0,
            }}
            aria-hidden="true"
          >
            <Rank
              name={row.name}
              costAmount={row.costAmount}
              storyDescription={row.storyDescription}
              didacticDescription={row.didacticDescription}
              shopItems={row.shopItems ?? []}
              discountPercent={row.discount ?? 0}
              iconFile={row.iconFile}
            />
          </div>,
          document.body,
        )
        : null}
    </>
  );
}
