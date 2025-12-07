import React from 'react';
import type { ProductCategoryView } from '../../../../api/gen/types.gen';
import { useTranslation } from '../../../../core/i18n';
import { InlineCreateCategoryModal } from '../../../product_categories';
import { DuplicateConflictDialog } from '../../shared/components/DuplicateConflictDialog';
import { RestrictDeleteDialog } from '../../shared/components/RestrictDeleteDialog';
import { ConfirmDialog } from '../../../../shared/components/dialogs';

export interface ProductDetailsDialogsProps {
  // Create category dialog
  isCreateCategoryOpen: boolean;
  onCreateCategoryClose: () => void;
  onCategoryCreated: (category: ProductCategoryView) => void;

  // Duplicate conflict dialog
  duplicateConflict: any | null;
  onDuplicateConflictChange: (open: boolean) => void;
  onConflictRename: () => void;
  onConflictNavigate: (productId: string) => void;

  // Delete dialog
  isDeleteDialogOpen: boolean;
  onDeleteDialogChange: (open: boolean) => void;
  onConfirmDelete: () => Promise<void>;
  isDeletePending: boolean;
  productName: string;

  // Restrict dialog
  isRestrictDialogOpen: boolean;
  onRestrictDialogChange: (open: boolean) => void;
  onArchiveFromRestrict: () => Promise<void>;
  isArchivePending: boolean;
}

/**
 * Consolidates all dialog components for ProductDetailsPage
 */
export const ProductDetailsDialogs: React.FC<ProductDetailsDialogsProps> = ({
  isCreateCategoryOpen,
  onCreateCategoryClose,
  onCategoryCreated,
  duplicateConflict,
  onDuplicateConflictChange,
  onConflictRename,
  onConflictNavigate,
  isDeleteDialogOpen,
  onDeleteDialogChange,
  onConfirmDelete,
  isDeletePending,
  productName,
  isRestrictDialogOpen,
  onRestrictDialogChange,
  onArchiveFromRestrict,
  isArchivePending,
}) => {
  const { t } = useTranslation();

  return (
    <>
      <InlineCreateCategoryModal
        isOpen={isCreateCategoryOpen}
        onClose={onCreateCategoryClose}
        onCreated={onCategoryCreated}
      />

      <DuplicateConflictDialog
        open={duplicateConflict !== null}
        onOpenChange={onDuplicateConflictChange}
        conflictProductId={duplicateConflict?.productId ?? ''}
        onRename={onConflictRename}
        onGoToExisting={onConflictNavigate}
      />

      <ConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={onDeleteDialogChange}
        title={t('products.dialogs.delete.title')}
        description={t('products.dialogs.delete.description', { name: productName })}
        confirmText={t('products.dialogs.delete.confirm')}
        cancelText={t('common.cancel')}
        isPending={isDeletePending}
        variant="destructive"
        onConfirm={onConfirmDelete}
      />

      <RestrictDeleteDialog
        open={isRestrictDialogOpen}
        onOpenChange={onRestrictDialogChange}
        onArchive={onArchiveFromRestrict}
        isArchiving={isArchivePending}
      />
    </>
  );
};
