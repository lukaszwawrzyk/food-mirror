import React from 'react';

import { ConfirmDialog } from '../../../../shared/components/dialogs';
import type { ProductListItem } from '../../shared/types/ProductListItem';
import { RestrictDeleteDialog } from '../../shared/components/RestrictDeleteDialog';

interface DeleteDialogText {
  title: string;
  confirmLabel: string;
  cancelLabel: string;
  getDescription: (name: string) => string;
}

interface ProductsListDialogsProps {
  deleteTarget: ProductListItem | null;
  onDeleteOpenChange: (open: boolean) => void;
  onConfirmDelete: () => void;
  isDeleteProcessing: boolean;
  deleteDialogText: DeleteDialogText;
  restrictTarget: ProductListItem | null;
  onRestrictOpenChange: (open: boolean) => void;
  onArchiveFromRestrict: () => void;
  isRestrictArchiving: boolean;
}

export const ProductsListDialogs: React.FC<ProductsListDialogsProps> = ({
  deleteTarget,
  onDeleteOpenChange,
  onConfirmDelete,
  isDeleteProcessing,
  deleteDialogText,
  restrictTarget,
  onRestrictOpenChange,
  onArchiveFromRestrict,
  isRestrictArchiving,
}) => {
  return (
    <>
      {deleteTarget ? (
        <ConfirmDialog
          open
          onOpenChange={onDeleteOpenChange}
          title={deleteDialogText.title}
          description={deleteDialogText.getDescription(deleteTarget.name)}
          confirmText={deleteDialogText.confirmLabel}
          cancelText={deleteDialogText.cancelLabel}
          isPending={isDeleteProcessing}
          variant="destructive"
          onConfirm={onConfirmDelete}
        />
      ) : null}

      {restrictTarget ? (
        <RestrictDeleteDialog
          open
          onOpenChange={onRestrictOpenChange}
          onArchive={onArchiveFromRestrict}
          isArchiving={isRestrictArchiving}
        />
      ) : null}
    </>
  );
};
