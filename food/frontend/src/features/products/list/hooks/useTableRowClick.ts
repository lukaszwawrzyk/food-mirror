import { useCallback } from 'react';
import type { Row } from '@tanstack/react-table';
import type { ProductListItem } from '../../shared/types/ProductListItem';
import type { ProductOutput } from '../../../../api/gen/types.gen';

interface UseTableRowClickProps {
  onEdit: (product: ProductOutput) => void;
}

/**
 * Hook for handling table row click interactions
 * Prevents navigation when clicking on action column
 */
export const useTableRowClick = ({ onEdit }: UseTableRowClickProps) => {
  const handleRowClick = useCallback(
    (e: React.MouseEvent<HTMLTableRowElement>, row: Row<ProductListItem>) => {
      // Find the cell that was clicked within this row
      const targetCell = (e.target as HTMLElement).closest('td') as HTMLTableCellElement | null;
      if (!targetCell) {
        return;
      }

      // Get the cell index from its position in the row
      const cellsInRow = Array.from((e.currentTarget as HTMLTableRowElement).cells);
      const clickedCellIndex = cellsInRow.indexOf(targetCell);

      // Check if the clicked cell belongs to the actions column via the column definition
      if (clickedCellIndex >= 0) {
        const clickedColumn = row.getVisibleCells()[clickedCellIndex]?.column;
        if ((clickedColumn?.columnDef.meta as any)?.isActionColumn) {
          return;
        }
      }

      onEdit(row.original);
    },
    [onEdit],
  );

  return { handleRowClick };
};
