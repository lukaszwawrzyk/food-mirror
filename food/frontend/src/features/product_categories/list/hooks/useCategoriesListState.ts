import React from 'react';
import type { ProductCategoryView } from '../../../../api/gen/types.gen';
import { normalizeForCompare } from '../utils/nameNormalization';

/**
 * Custom hook for managing categories list state.
 * Consolidates delete dialog state, pending operations tracking, and name index creation.
 */
export const useCategoriesListState = (categories: ProductCategoryView[]) => {
  const [pendingRenameIds, setPendingRenameIds] = React.useState<string[]>([]);
  const [deleteDialog, setDeleteDialog] = React.useState<
    | {
        category: { id: string; name: string };
        productCount: number;
      }
    | null
  >(null);
  const [pendingDeleteId, setPendingDeleteId] = React.useState<string | null>(null);
  const [isSpinnerVisible, setSpinnerVisible] = React.useState(false);

  // Create normalized name index for duplicate prevention
  const nameIndex = React.useMemo(() => {
    const index = new Map<string, string>();
    for (const category of categories) {
      index.set(normalizeForCompare(category.name), category.id);
    }
    return index;
  }, [categories]);

  // Convert pending rename IDs array to Set for O(1) lookup
  const pendingRenameSet = React.useMemo(() => new Set(pendingRenameIds), [pendingRenameIds]);

  const addPendingRename = (id: string) => {
    setPendingRenameIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const removePendingRename = (id: string) => {
    setPendingRenameIds((prev) => prev.filter((item) => item !== id));
  };

  const isDeleteDialogOpen = Boolean(deleteDialog);

  return {
    // Dialog states
    deleteDialog,
    setDeleteDialog,
    isDeleteDialogOpen,
    pendingDeleteId,
    setPendingDeleteId,

    // Rename tracking
    pendingRenameIds,
    pendingRenameSet,
    addPendingRename,
    removePendingRename,

    // Spinner visibility
    isSpinnerVisible,
    setSpinnerVisible,

    // Data transformation
    nameIndex,
  };
};
