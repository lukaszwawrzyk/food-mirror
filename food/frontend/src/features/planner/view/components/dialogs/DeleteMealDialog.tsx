import React from 'react';

import { ConfirmDialog } from '../../../../../shared/components/dialogs';
import { useTranslation } from '../../../../../core/i18n';

interface DeleteMealDialogProps {
  isOpen: boolean;
  mealName: string;
  onClose: () => void;
  onConfirm: () => void;
  isPending?: boolean;
  translationKey?: 'deleteMealInCell' | 'deleteAllOccurrences';
}

export const DeleteMealDialog: React.FC<DeleteMealDialogProps> = ({
  isOpen,
  mealName,
  onClose,
  onConfirm,
  isPending = false,
  translationKey = 'deleteMealInCell',
}) => {
  const { t } = useTranslation();

  const getTranslation = (key: string) => {
    if (translationKey === 'deleteMealInCell') {
      const fullKey = `recipes.planner.meal.dialogs.deleteMealInCell.${key}` as any;
      return t(fullKey, key === 'description' ? { name: mealName } : undefined);
    } else {
      const fullKey = `recipes.planner.meal.dialogs.deleteAllOccurrences.${key}` as any;
      return t(fullKey, key === 'description' ? { name: mealName } : undefined);
    }
  };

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
    <ConfirmDialog
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={getTranslation('title')}
      description={getTranslation('description')}
      cancelText={getTranslation('cancel')}
      confirmText={getTranslation('confirm')}
      confirmPendingText={getTranslation('confirmPending')}
      onConfirm={handleConfirm}
      isPending={isPending}
      variant="destructive"
    />
  );
};
