import React from 'react';

import { useTranslation } from '../../../../core/i18n';
import { ConfirmDialog } from '../../../../shared/components/dialogs';

interface RestrictDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onArchive: () => void | Promise<void>;
  isArchiving?: boolean;
}

export const RestrictDeleteDialog: React.FC<RestrictDeleteDialogProps> = ({
  open,
  onOpenChange,
  onArchive,
  isArchiving = false,
}) => {
  const { t } = useTranslation();

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('products.dialogs.restrict.title')}
      description={t('products.dialogs.restrict.description')}
      cancelText={t('common.cancel')}
      confirmText={t('products.dialogs.restrict.archiveCta')}
      onConfirm={onArchive}
      isPending={isArchiving}
    />
  );
};
