import React from 'react';

import { useTranslation } from '../../../../../core/i18n';
import { ConfirmDialog } from '../../../../../shared/components/dialogs';

interface LogoutAllDialogProps {
  isOpen: boolean;
  isProcessing?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const LogoutAllDialog: React.FC<LogoutAllDialogProps> = ({
  isOpen,
  isProcessing = false,
  onConfirm,
  onCancel,
}) => {
  const { t } = useTranslation();

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      if (!open) {
        onCancel();
      }
    },
    [onCancel],
  );

  return (
    <ConfirmDialog
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={t('sessions.dialogs.logoutAll.title')}
      description={t('sessions.dialogs.logoutAll.description')}
      confirmText={t('sessions.dialogs.logoutAll.confirm')}
      cancelText={t('common.cancel')}
      isPending={isProcessing}
      variant="destructive"
      onConfirm={onConfirm}
    />
  );
};
