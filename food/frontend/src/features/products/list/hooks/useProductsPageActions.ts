import React from 'react';
import type { HistoryState } from '@tanstack/react-router';
import { useNavigate } from '@tanstack/react-router';

import { useMutationExecutor } from '../../../../shared/errors/useMutationExecutor';
import { useTranslation } from '../../../../core/i18n';
import { setProductsOriginState } from '../../shared/utils/historyState.utils';
import type { ProductListItem } from '../../shared/types/ProductListItem';
import type { ProductsListSearchState } from '../../shared/utils/listState.url';
import type { UseMutationResult } from '@tanstack/react-query';

interface UseProductsPageActionsParams {
  deleteProduct: UseMutationResult<any, Error, string>;
  archiveProduct: UseMutationResult<any, Error, string>;
  deleteTarget: ProductListItem | null;
  restrictTarget: ProductListItem | null;
  search: ProductsListSearchState;
  onDeleteDialogClose: () => void;
  onRestrictDialogClose: () => void;
  onDeleteRestricted: (product: ProductListItem) => void;
}

export const useProductsPageActions = ({
  deleteProduct,
  archiveProduct,
  deleteTarget,
  restrictTarget,
  search,
  onDeleteDialogClose,
  onRestrictDialogClose,
  onDeleteRestricted,
}: UseProductsPageActionsParams) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const execute = useMutationExecutor();

  const handleEditProduct = React.useCallback(
    (product: ProductListItem) => {
      void navigate({
        to: '/products/$productId',
        params: { productId: product.id },
        state: (previous: HistoryState) => setProductsOriginState(previous, search),
      });
    },
    [navigate, search],
  );

  const handleCreateProduct = React.useCallback(() => {
    void navigate({ to: '/products/new' });
  }, [navigate]);

  const handleConfirmDelete = React.useCallback(async () => {
    if (!deleteTarget) {
      return;
    }

    await execute(deleteProduct.mutateAsync, deleteTarget.id, {
      successToast: t('products.list.toasts.deleted', { name: deleteTarget.name }),
      onConflict: () => onDeleteRestricted(deleteTarget),
    });
    onDeleteDialogClose();
  }, [
    deleteProduct,
    deleteTarget,
    onDeleteDialogClose,
    onDeleteRestricted,
    execute,
    t,
  ]);

  const handleArchiveFromRestrict = React.useCallback(async () => {
    if (!restrictTarget) {
      return;
    }

    await execute(archiveProduct.mutateAsync, restrictTarget.id, {
      successToast: t('products.list.toasts.archived', { name: restrictTarget.name }),
    });
    onRestrictDialogClose();
  }, [archiveProduct, onRestrictDialogClose, restrictTarget, execute, t]);

  const deleteDialogText = React.useMemo(
    () => ({
      title: t('products.dialogs.delete.title'),
      confirmLabel: t('products.dialogs.delete.confirm'),
      cancelLabel: t('common.cancel'),
      getDescription: (name: string) => t('products.dialogs.delete.description', { name }),
    }),
    [t],
  );

  const isDeleteProcessing = deleteProduct.isPending && deleteProduct.variables === deleteTarget?.id;
  const isRestrictArchiving = archiveProduct.isPending && archiveProduct.variables === restrictTarget?.id;

  return {
    handleEditProduct,
    handleCreateProduct,
    handleConfirmDelete,
    handleArchiveFromRestrict,
    deleteDialogText,
    isDeleteProcessing,
    isRestrictArchiving,
  };
};
