import React from 'react';

import { useTranslation } from '../../../../core/i18n';
import { ConfirmDialog } from '../../../../shared/components/dialogs';

interface CategoryDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoryName: string;
  productCount?: number | null;
  onConfirm: () => void | Promise<void>;
  isProcessing?: boolean;
}

export const CategoryDeleteDialog: React.FC<CategoryDeleteDialogProps> = ({
  open,
  onOpenChange,
  categoryName,
  productCount,
  onConfirm,
  isProcessing = false,
}) => {
  const { t } = useTranslation();

  const description = React.useMemo(() => {
    if (typeof productCount === 'number' && productCount > 0) {
      return t('products.dialogs.categories.delete.descriptionWithCount', {
        name: categoryName,
        count: productCount,
      });
    }

    return t('products.dialogs.categories.delete.description', {
      name: categoryName,
    });
  }, [categoryName, productCount, t]);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('products.dialogs.categories.delete.title')}
      description={description}
      confirmText={t('products.dialogs.categories.delete.confirm')}
      cancelText={t('common.cancel')}
      isPending={isProcessing}
      variant="destructive"
      onConfirm={onConfirm}
    />
  );
};
