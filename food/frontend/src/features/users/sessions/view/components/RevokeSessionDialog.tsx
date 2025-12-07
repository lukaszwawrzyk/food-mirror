import React from 'react';

import { useTranslation } from '../../../../../core/i18n';
import { ConfirmDialog } from '../../../../../shared/components/dialogs';
import type { SessionViewModel } from '../types';

interface RevokeSessionDialogProps {
  session: SessionViewModel | null;
  isProcessing?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const RevokeSessionDialog: React.FC<RevokeSessionDialogProps> = ({
  session,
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

  const deviceLabel = session?.userAgent ?? t('sessions.table.unknownDevice');

  return (
    <ConfirmDialog
      open={Boolean(session)}
      onOpenChange={handleOpenChange}
      title={t('sessions.dialogs.revoke.title')}
      description={session ? t('sessions.dialogs.revoke.description', { device: deviceLabel }) : undefined}
      confirmText={t('sessions.dialogs.revoke.confirm')}
      cancelText={t('common.cancel')}
      isPending={isProcessing}
      variant="destructive"
      onConfirm={onConfirm}
    />
  );
};
