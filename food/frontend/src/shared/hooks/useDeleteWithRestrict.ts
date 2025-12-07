import React from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { ApiError } from '../../shared/errors/ApiError';

/**
 * Reusable hook for managing a delete flow that can be restricted
 * When an item cannot be deleted due to dependencies, offers an alternative action (e.g., archive)
 *
 * Pattern:
 * 1. User initiates delete
 * 2. API returns 409 Conflict error
 * 3. Switch to restrict dialog offering alternative action
 *
 * @example
 * const { deleteTarget, restrictTarget, handleConfirmDelete, ... } = useDeleteWithRestrict({
 *   deleteMutation: deleteProductMutation,
 *   archiveMutation: archiveProductMutation,
 *   onDeleteSuccess: () => toast.success('Deleted'),
 *   onArchiveSuccess: () => toast.success('Archived'),
 * });
 */
export interface UseDeleteWithRestrictParams<T extends { id: string; name: string }> {
  deleteMutation: UseMutationResult<any, Error, string>;
  archiveMutation?: UseMutationResult<any, Error, string>;
  onDeleteSuccess?: (target: T) => void;
  onArchiveSuccess?: (target: T) => void;
}

export interface UseDeleteWithRestrictReturn<T extends { id: string; name: string }> {
  deleteTarget: T | null;
  restrictTarget: T | null;
  setDeleteTarget: (target: T | null) => void;
  setRestrictTarget: (target: T | null) => void;
  handleConfirmDelete: () => Promise<void>;
  handleArchiveFromRestrict: () => Promise<void>;
  isDeleteProcessing: boolean;
  isRestrictArchiving: boolean;
}

/**
 * Manages delete flow with fallback to restrict (e.g., archive) when delete is blocked by 409 Conflict
 */
export const useDeleteWithRestrict = <T extends { id: string; name: string }>({
  deleteMutation,
  archiveMutation,
  onDeleteSuccess,
  onArchiveSuccess,
}: UseDeleteWithRestrictParams<T>): UseDeleteWithRestrictReturn<T> => {
  const [deleteTarget, setDeleteTarget] = React.useState<T | null>(null);
  const [restrictTarget, setRestrictTarget] = React.useState<T | null>(null);

  const handleConfirmDelete = React.useCallback(async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      onDeleteSuccess?.(deleteTarget);
      setDeleteTarget(null);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // Delete is restricted, offer alternative
        setDeleteTarget(null);
        setRestrictTarget(deleteTarget);
        return;
      }
      throw error;
    }
  }, [deleteTarget, deleteMutation, onDeleteSuccess]);

  const handleArchiveFromRestrict = React.useCallback(async () => {
    if (!restrictTarget || !archiveMutation) {
      return;
    }

    await archiveMutation.mutateAsync(restrictTarget.id);
    onArchiveSuccess?.(restrictTarget);
    setRestrictTarget(null);
  }, [restrictTarget, archiveMutation, onArchiveSuccess]);

  const isDeleteProcessing = deleteMutation.isPending && deleteMutation.variables === deleteTarget?.id;
  const isRestrictArchiving =
    archiveMutation?.isPending && archiveMutation?.variables === restrictTarget?.id;

  return {
    deleteTarget,
    restrictTarget,
    setDeleteTarget,
    setRestrictTarget,
    handleConfirmDelete,
    handleArchiveFromRestrict,
    isDeleteProcessing,
    isRestrictArchiving: isRestrictArchiving ?? false,
  };
};
