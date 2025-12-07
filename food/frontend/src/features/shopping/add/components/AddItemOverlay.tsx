import React from 'react';

import { Dialog, DialogDescription, DialogHeader, DialogTitle } from '../../../../shared/components/ui/dialog';
import { useTranslation } from '../../../../core/i18n';
import type { AddItemFormValues } from '../shared/types';
import { AddItemForm } from './AddItemForm';
import { ModalSurface } from '../../../../shared/components/layout/Modal';

interface AddItemOverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pending: boolean;
  onSubmit: (values: AddItemFormValues) => Promise<void> | void;
  onCancel: () => void;
  disabled?: boolean;
  existingProductIds?: Set<string>;
}

export const AddItemOverlay: React.FC<AddItemOverlayProps> = ({
  open,
  onOpenChange,
  pending,
  onSubmit,
  onCancel,
  disabled = false,
  existingProductIds,
}) => {
  const { t } = useTranslation();

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (pending && !nextOpen) {
        return;
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange, pending],
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <ModalSurface
        maxWidth="narrow"
        mobileMode="drawer"
        onInteractOutside={(event) => {
          if (pending) {
            event.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{t('shopping.latest.add.overlayTitle')}</DialogTitle>
          <DialogDescription>{t('shopping.latest.add.overlayDescription')}</DialogDescription>
        </DialogHeader>
        <AddItemForm pending={pending} onSubmit={onSubmit} onCancel={onCancel} disabled={disabled} existingProductIds={existingProductIds} />
      </ModalSurface>
    </Dialog>
  );
};
