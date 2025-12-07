import React from 'react';
import { ConfirmDialog } from '../../../../../shared/components/dialogs/ConfirmDialog';
import { useTranslation } from '../../../../../core/i18n';

interface TemplateDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateName: string;
  onConfirm: () => void;
  isDeleting?: boolean;
}

export const TemplateDeleteDialog: React.FC<TemplateDeleteDialogProps> = ({
  open,
  onOpenChange,
  templateName,
  onConfirm,
  isDeleting = false,
}) => {
  const { t } = useTranslation();

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('recipes.templates.detail.delete.title')}
      description={t('recipes.templates.detail.delete.description', { name: templateName })}
      cancelText={t('recipes.templates.detail.delete.cancel')}
      confirmText={t('recipes.templates.detail.delete.confirm')}
      confirmPendingText={t('recipes.templates.detail.delete.confirmPending')}
      onConfirm={onConfirm}
      isPending={isDeleting}
      variant="destructive"
    />
  );
};
