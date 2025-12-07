import React from 'react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../../../shared/components/ui/dialog';
import { Button } from '../../../../../shared/components/ui/button';
import { useTranslation } from '../../../../../core/i18n';

interface SplitMealDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPending?: boolean;
}

export const SplitMealDialog: React.FC<SplitMealDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isPending = false,
}) => {
  const { t } = useTranslation();

  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('recipes.planner.meal.dialogs.split.title')}</DialogTitle>
          <DialogDescription>
            {t('recipes.planner.meal.dialogs.split.description')}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            {t('recipes.planner.meal.dialogs.split.cancel')}
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={isPending}>
            {isPending
              ? t('recipes.planner.meal.dialogs.split.confirmPending')
              : t('recipes.planner.meal.dialogs.split.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
