import React from 'react';

import { useTranslation } from '../../../../core/i18n';
import { useMutationExecutor } from '../../../../shared/errors/useMutationExecutor';
import {
  useArchiveProduct,
  useUnarchiveProduct,
  useDeleteProduct,
} from '../../services/products.queries';
import type { ProductListItem } from '../../shared/types/ProductListItem';

interface UseProductsActionsProps {
  onDeleteRestricted?: (product: ProductListItem) => void;
}

export const useProductsActions = ({ onDeleteRestricted }: UseProductsActionsProps = {}) => {
  const { t } = useTranslation();
  const execute = useMutationExecutor();
  const archiveProduct = useArchiveProduct();
  const unarchiveProduct = useUnarchiveProduct();
  const deleteProduct = useDeleteProduct();

  const disabledProductIds = React.useMemo(
    () => {
      const ids = new Set<string>();
      if (archiveProduct.isPending && archiveProduct.variables) {
        ids.add(archiveProduct.variables);
      }
      if (unarchiveProduct.isPending && unarchiveProduct.variables) {
        ids.add(unarchiveProduct.variables);
      }
      if (deleteProduct.isPending && deleteProduct.variables) {
        ids.add(deleteProduct.variables);
      }
      return ids;
    },
    [
      archiveProduct.isPending,
      archiveProduct.variables,
      unarchiveProduct.isPending,
      unarchiveProduct.variables,
      deleteProduct.isPending,
      deleteProduct.variables,
    ],
  );

  const handleArchiveProduct = React.useCallback(
    async (product: ProductListItem) => {
      await execute(archiveProduct.mutateAsync, product.id, {
        successToast: t('products.list.toasts.archived', { name: product.name }),
      });
    },
    [archiveProduct, execute, t],
  );

  const handleUnarchiveProduct = React.useCallback(
    async (product: ProductListItem) => {
      await execute(unarchiveProduct.mutateAsync, product.id, {
        successToast: t('products.list.toasts.unarchived', { name: product.name }),
      });
    },
    [execute, t, unarchiveProduct],
  );

  const handleDeleteProduct = React.useCallback(
    async (product: ProductListItem) => {
      await execute(deleteProduct.mutateAsync, product.id, {
        successToast: t('products.list.toasts.deleted', { name: product.name }),
        onConflict: () => onDeleteRestricted?.(product),
      });
    },
    [deleteProduct, execute, t, onDeleteRestricted],
  );

  return {
    disabledProductIds,
    handleArchiveProduct,
    handleUnarchiveProduct,
    handleDeleteProduct,
    deleteProduct,
    archiveProduct,
  };
};
