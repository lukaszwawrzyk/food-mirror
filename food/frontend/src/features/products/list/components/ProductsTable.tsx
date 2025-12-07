import React from 'react';
import {
  OnChangeFn,
  SortingState,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';

import { useTranslation } from '../../../../core/i18n';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../../shared/components/ui/table';
import { cn } from '../../../../shared/utils/cn.utils';
import type { ProductOutput } from '../../../../api/gen/types.gen';
import type { ProductListItem } from '../../shared/types/ProductListItem';
import { getColumnWidthClass, getCellAlignClass } from '../../shared/utils/tableHelpers';
import { useTableRowClick } from '../hooks/useTableRowClick';
import { createProductsTableColumns } from '../../shared/config/productsTableColumns';
import { ProductsTableSkeleton } from './ProductsTableSkeleton';
import { DataCard, DataCardHeader, DataCardContent } from '../../../../shared/components/cards';
import { EmptyState } from '../../../../shared/components/feedback/EmptyState';

interface ProductsTableProps {
  products: ProductListItem[];
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
  onEdit: (product: ProductOutput) => void;
  onArchive: (product: ProductOutput) => void;
  onUnarchive: (product: ProductOutput) => void;
  onDelete: (product: ProductOutput) => void;
  disabledProductIds?: Set<string>;
  isLoading?: boolean;
  isFetching?: boolean;
  highlightedProductId?: string | null;
}

export const ProductsTable: React.FC<ProductsTableProps> = ({
  products,
  sorting,
  onSortingChange,
  onEdit,
  onArchive,
  onUnarchive,
  onDelete,
  disabledProductIds,
  isLoading = false,
  isFetching = false,
  highlightedProductId,
}) => {
  const { t } = useTranslation();
  const { handleRowClick } = useTableRowClick({ onEdit });

  const columns = React.useMemo(
    () =>
      createProductsTableColumns({
        t,
        onEdit,
        onArchive,
        onUnarchive,
        onDelete,
        disabledProductIds,
      }),
    [t, disabledProductIds, onArchive, onDelete, onEdit, onUnarchive],
  );

  const table = useReactTable({
    data: products,
    columns,
    state: { sorting },
    onSortingChange,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
  });

  const rows = table.getRowModel().rows;
  const showEmptyState = !isLoading && rows.length === 0;

  return (
    <DataCard>
      <DataCardHeader
        title={t('products.list.table.caption')}
        loading={isFetching}
      />
      <DataCardContent>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="divide-x divide-border/50">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className={cn('whitespace-nowrap p-0', getColumnWidthClass(header.column.id))}>
                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? <ProductsTableSkeleton /> : null}

            {showEmptyState ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="p-0">
                  <EmptyState
                    title={t('products.list.empty.title')}
                    description={t('products.list.empty.description')}
                  />
                </TableCell>
              </TableRow>
            ) : null}

            {!isLoading && !showEmptyState
              ? rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? 'selected' : undefined}
                  className={cn({
                    'opacity-60': row.original.isArchived,
                    'bg-accent/20 ring-1 ring-accent/40 transition-colors':
                      highlightedProductId === row.original.id,
                    'cursor-pointer hover:bg-muted/50 transition-colors': true,
                  })}
                  onClick={(e) => handleRowClick(e, row)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        getColumnWidthClass(cell.column.id),
                        getCellAlignClass(cell.column.id),
                      )}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
              : null}
          </TableBody>
        </Table>
      </DataCardContent>
    </DataCard>
  );
};

