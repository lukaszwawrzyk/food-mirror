import React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useNavigate } from '@tanstack/react-router';
import type { HistoryState } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ProductFormValues } from '../../form/utils/productForm.utils';
import type { ProductCategoryView } from '../../../../api/gen/types.gen';
import { useTranslation } from '../../../../core/i18n';
import { useMutationExecutor } from '../../../../shared/errors/useMutationExecutor';
import type { ProductsListSearchState } from '../../shared/utils/listState.url';
import { DEFAULT_PRODUCTS_SEARCH, sanitizeProductsSearch } from '../../shared/utils/listState.url';
import {
  stripProductsOriginState,
  setProductsOriginState,
} from '../../shared/utils/historyState.utils';
import { categoryQueryMatcher } from '../../form/utils/productForm.utils';
import { invalidateProductQueries, removeProductQuery } from '../../shared/utils/productQueryInvalidation';

export interface UseProductDetailsActionsOptions {
  productId: string;
  originSearch: ProductsListSearchState | undefined;
  form: UseFormReturn<ProductFormValues>;
  archiveMutation: {
    mutateAsync: () => Promise<unknown>;
    isPending: boolean;
  };
  deleteMutation: {
    mutateAsync: () => Promise<unknown>;
    isPending: boolean;
  };
  setDeleteDialogOpen: (open: boolean) => void;
  setRestrictDialogOpen: (open: boolean) => void;
  setCreateCategoryOpen: (open: boolean) => void;
  setCreatedCategory: (category: ProductCategoryView | null) => void;
  setDuplicateConflict: (conflict: any | null) => void;
}

export interface UseProductDetailsActionsReturn {
  handleCancel: () => void;
  handleCreateCategory: () => void;
  handleCategoryCreated: (category: ProductCategoryView) => void;
  handleConflictRename: () => void;
  handleConflictNavigate: (targetProductId: string) => void;
  handleConfirmDelete: () => Promise<void>;
  handleArchiveFromRestrict: () => Promise<void>;
}

/**
 * Consolidates all action handlers for ProductDetailsPage
 */
export const useProductDetailsActions = ({
  productId,
  originSearch,
  form,
  archiveMutation,
  deleteMutation,
  setDeleteDialogOpen,
  setRestrictDialogOpen,
  setCreateCategoryOpen,
  setCreatedCategory,
  setDuplicateConflict,
}: UseProductDetailsActionsOptions): UseProductDetailsActionsReturn => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const execute = useMutationExecutor();

  const handleCancel = React.useCallback(() => {
    const nextSearch = sanitizeProductsSearch(originSearch ?? DEFAULT_PRODUCTS_SEARCH);
    void navigate({
      to: '/products',
      search: nextSearch,
      state: (previous: HistoryState | undefined) => stripProductsOriginState(previous),
    });
  }, [navigate, originSearch]);

  const handleCreateCategory = React.useCallback(() => {
    setCreateCategoryOpen(true);
  }, [setCreateCategoryOpen]);

  const handleCategoryCreated = React.useCallback(
    (category: ProductCategoryView) => {
      setCreatedCategory(category);
      setCreateCategoryOpen(false);
      toast.success(t('productCategories.toasts.created', { name: category.name }));
      void queryClient.invalidateQueries({ predicate: categoryQueryMatcher });
    },
    [queryClient, setCreateCategoryOpen, setCreatedCategory, t],
  );

  const handleConflictRename = React.useCallback(() => {
    setDuplicateConflict(null);
    form.setFocus('name');
  }, [form, setDuplicateConflict]);

  const handleConflictNavigate = React.useCallback(
    (targetProductId: string) => {
      setDuplicateConflict(null);
      const baseSearch = sanitizeProductsSearch(originSearch ?? DEFAULT_PRODUCTS_SEARCH);
      const nextSearch = sanitizeProductsSearch({
        ...baseSearch,
        page: 1,
      });
      void navigate({
        to: '/products/$productId',
        params: { productId: targetProductId },
        state: (previous: HistoryState | undefined) => setProductsOriginState(previous, nextSearch),
      });
    },
    [navigate, originSearch, setDuplicateConflict],
  );

  const handleConfirmDelete = React.useCallback(async () => {
    const result = await execute(deleteMutation.mutateAsync, undefined, {
      successToast: t('products.details.toastDeleted'),
      onConflict: () => {
        setDeleteDialogOpen(false);
        setRestrictDialogOpen(true);
      },
    });

    if (result !== undefined) {
      setDeleteDialogOpen(false);

      await invalidateProductQueries(queryClient, { productId });
      removeProductQuery(queryClient, productId);

      const nextSearch = sanitizeProductsSearch(originSearch ?? DEFAULT_PRODUCTS_SEARCH);
      await navigate({
        to: '/products',
        search: nextSearch,
        state: (previous: HistoryState | undefined) => stripProductsOriginState(previous),
      });
    }
  }, [
    deleteMutation,
    execute,
    navigate,
    originSearch,
    productId,
    queryClient,
    setDeleteDialogOpen,
    setRestrictDialogOpen,
    t,
  ]);

  const handleArchiveFromRestrict = React.useCallback(async () => {
    await archiveMutation.mutateAsync();
    setRestrictDialogOpen(false);
  }, [archiveMutation, setRestrictDialogOpen]);

  return {
    handleCancel,
    handleCreateCategory,
    handleCategoryCreated,
    handleConflictRename,
    handleConflictNavigate,
    handleConfirmDelete,
    handleArchiveFromRestrict,
  };
};
