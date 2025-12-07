import React from 'react';
import { useTranslation } from '../../../../core/i18n';
import { useCreateCategory, useDeleteCategory, useUpdateCategory } from '../services/categories.queries';
import { useMutationExecutor } from '../../../../shared/errors/useMutationExecutor';
import { useApiErrorToast } from '../../../../shared/errors/useApiErrorToast';
import { getCategory } from '../services/categories.api';
import type { ProductCategoryView } from '../../../../api/gen/types.gen';

interface UseCategoriesActionsProps {
  onDeleteDialogOpen: (category: { id: string; name: string }, productCount: number) => void;
  onDeleteStart: (id: string) => void;
  onDeleteEnd: (id: string) => void;
  onAddPendingRename: (id: string) => void;
  onRemovePendingRename: (id: string) => void;
}

/**
 * Custom hook for managing all category CRUD actions.
 * Handles create, rename, and delete operations with proper error handling and toast notifications.
 */
export const useCategoriesActions = ({
  onDeleteDialogOpen,
  onDeleteStart,
  onDeleteEnd,
  onAddPendingRename,
  onRemovePendingRename,
}: UseCategoriesActionsProps) => {
  const { t } = useTranslation();
  const execute = useMutationExecutor();
  const showApiErrorToast = useApiErrorToast();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const handleCreateCategory = React.useCallback(
    async (name: string) => {
      await execute(createCategory.mutateAsync, { name }, {
        successToast: t('productCategories.toasts.created', { name }),
      });
    },
    [createCategory, execute, t],
  );

  const handleRenameCategory = React.useCallback(
    async (category: ProductCategoryView, name: string) => {
      onAddPendingRename(category.id);
      await execute(updateCategory.mutateAsync, {
        id: category.id,
        body: {
          name,
          defaultStorageLocationId: category.defaultStorageLocationId,
        },
      }, {
        successToast: t('productCategories.toasts.renamed', { name }),
        onFinally: () => onRemovePendingRename(category.id),
      });
    },
    [updateCategory, execute, t, onAddPendingRename, onRemovePendingRename],
  );

  const handleUpdateStorageLocation = React.useCallback(
    async (category: ProductCategoryView, storageLocationId: string | null) => {
      await execute(updateCategory.mutateAsync, {
        id: category.id,
        body: {
          name: category.name,
          defaultStorageLocationId: storageLocationId,
        },
      });
    },
    [updateCategory, execute],
  );

  const handleRequestDelete = React.useCallback(
    async (category: { id: string; name: string }) => {
      try {
        const details = await getCategory(category.id, { withCounts: true });
        onDeleteDialogOpen(category, details.productCount ?? 0);
      } catch (error) {
        showApiErrorToast(error);
      }
    },
    [showApiErrorToast, onDeleteDialogOpen],
  );

  const handleDeleteCategory = React.useCallback(
    async (category: { id: string; name: string }) => {
      onDeleteStart(category.id);
      await execute(deleteCategory.mutateAsync, category.id, {
        successToast: t('productCategories.toasts.deleted', { name: category.name }),
        onFinally: () => onDeleteEnd(category.id),
      });
    },
    [deleteCategory, execute, t, onDeleteStart, onDeleteEnd],
  );

  return {
    handleCreateCategory,
    handleRenameCategory,
    handleUpdateStorageLocation,
    handleRequestDelete,
    handleDeleteCategory,
    isCreating: createCategory.isPending,
  };
};
