import React from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { SortableHeader } from '../../../../shared/components/table/SortableHeader';
import type { TranslationContextValue } from '../../../../core/i18n';
import type { ProductListItem } from '../types/ProductListItem';
import type { ProductOutput } from '../../../../api/gen/types.gen';
import { RowActionsMenu } from '../components/RowActionsMenu';
import { getCategoryDisplayName } from '../utils/categoryDisplay';

interface CreateProductsTableColumnsProps {
  t: TranslationContextValue['t'];
  onEdit: (product: ProductOutput) => void;
  onArchive: (product: ProductOutput) => void;
  onUnarchive: (product: ProductOutput) => void;
  onDelete: (product: ProductOutput) => void;
  disabledProductIds?: Set<string>;
}

/**
 * Create column definitions for the products table
 * Memoized to be used inside useMemo in the component
 */
export const createProductsTableColumns = ({
  t,
  onEdit,
  onArchive,
  onUnarchive,
  onDelete,
  disabledProductIds,
}: CreateProductsTableColumnsProps): ColumnDef<ProductListItem>[] => {

  return [
    {
      accessorKey: 'name',
      header: ({ column }) => <SortableHeader column={column} label={t('products.list.table.columns.name')} />,
      cell: ({ row }) => <span className="font-medium text-foreground">{row.original.name}</span>,
    },
    {
      id: 'kcal',
      accessorFn: (item) => item.nutrients.kcal,
      header: ({ column }) => <SortableHeader column={column} label={t('products.list.table.columns.kcal')} />,
      cell: ({ row }) => (
        <span className="text-sm text-foreground tabular-nums">{row.original.nutrients.kcal}</span>
      ),
    },
    {
      id: 'protein',
      accessorFn: (item) => item.nutrients.protein,
      header: ({ column }) => <SortableHeader column={column} label={t('products.list.table.columns.protein')} />,
      cell: ({ row }) => (
        <span className="text-sm text-foreground tabular-nums">{row.original.nutrients.protein}</span>
      ),
    },
    {
      id: 'fat',
      accessorFn: (item) => item.nutrients.fat,
      header: ({ column }) => <SortableHeader column={column} label={t('products.list.table.columns.fat')} />,
      cell: ({ row }) => (
        <span className="text-sm text-foreground tabular-nums">{row.original.nutrients.fat}</span>
      ),
    },
    {
      id: 'carbs',
      accessorFn: (item) => item.nutrients.carbs,
      header: ({ column }) => <SortableHeader column={column} label={t('products.list.table.columns.carbs')} />,
      cell: ({ row }) => (
        <span className="text-sm text-foreground tabular-nums">{row.original.nutrients.carbs}</span>
      ),
    },
    {
      accessorKey: 'categoryName',
      header: () => (
        <span className="block px-4 text-muted-foreground">{t('products.list.table.columns.category')}</span>
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {getCategoryDisplayName(
            row.original.categoryId,
            row.original.categoryName,
            t('products.list.table.categoryFallback'),
          )}
        </span>
      ),
    },
    {
      id: 'actions',
      enableSorting: false,
      header: () => <span className="sr-only">{t('products.list.table.columns.actions')}</span>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <RowActionsMenu
            product={row.original}
            onEdit={onEdit}
            onArchive={onArchive}
            onUnarchive={onUnarchive}
            onDelete={onDelete}
            disableActions={disabledProductIds?.has(row.original.id) ?? false}
          />
        </div>
      ),
      meta: {
        isActionColumn: true,
      },
    },
  ];
};
