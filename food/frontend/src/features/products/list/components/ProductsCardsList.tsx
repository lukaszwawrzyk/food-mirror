import React from 'react';

import { useTranslation } from '../../../../core/i18n';
import { cn } from '../../../../shared/utils/cn.utils';
import { Grid } from '../../../../shared/components/layout';
import {
  EmptyStateCard,
  DataItemCard,
  HighlightedRow,
} from '../../../../shared/components/cards';
import type { ProductOutput } from '../../../../api/gen/types.gen';
import { RowActionsMenu } from '../../shared/components/RowActionsMenu';
import { getCategoryDisplayName } from '../../shared/utils/categoryDisplay';
import type { ProductListItem } from '../../shared/types/ProductListItem';

interface ProductsCardsListProps {
  products: ProductListItem[];
  onEdit: (product: ProductOutput) => void;
  onArchive: (product: ProductOutput) => void;
  onUnarchive: (product: ProductOutput) => void;
  onDelete: (product: ProductOutput) => void;
  disabledProductIds?: Set<string>;
  highlightedProductId?: string | null;
}

export const ProductsCardsList: React.FC<ProductsCardsListProps> = ({
  products,
  onEdit,
  onArchive,
  onUnarchive,
  onDelete,
  disabledProductIds,
  highlightedProductId,
}) => {
  const { t } = useTranslation();

  if (products.length === 0) {
    return (
      <EmptyStateCard padding="spacious">
        <p className="text-base font-medium text-foreground">{t('products.list.empty.title')}</p>
        <p className="max-w-md text-sm text-muted-foreground">{t('products.list.empty.description')}</p>
      </EmptyStateCard>
    );
  }

  return (
    <Grid className="sm:grid-cols-2">
      {products.map((product) => {
        const isDisabled = disabledProductIds?.has(product.id) ?? false;
        const isHighlighted = highlightedProductId === product.id;

        return (
          <HighlightedRow
            key={product.id}
            asChild
            variant="accent"
            intensity={isHighlighted ? 'medium' : undefined}
            className={cn({
              'opacity-60': product.isArchived,
            })}
          >
            <DataItemCard
              title={product.name}
              subtitle={getCategoryDisplayName(
                product.categoryId,
                product.categoryName,
                t('products.list.table.categoryFallback')
              )}
              content={t('products.list.cards.nutrients', {
                kcal: product.nutrients.kcal,
                protein: product.nutrients.protein,
                fat: product.nutrients.fat,
                carbs: product.nutrients.carbs,
              })}
              actions={
                <RowActionsMenu
                  product={product}
                  onEdit={onEdit}
                  onArchive={onArchive}
                  onUnarchive={onUnarchive}
                  onDelete={onDelete}
                  disableActions={isDisabled}
                />
              }
            />
          </HighlightedRow>
        );
      })}
    </Grid>
  );
};
