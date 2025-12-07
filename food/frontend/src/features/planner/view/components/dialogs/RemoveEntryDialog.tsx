import React from 'react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../../shared/components/ui/select';
import { Label } from '../../../../../shared/components/ui/label';
import { VStack } from '../../../../../shared/components/layout';
import { ConfirmDialog } from '../../../../../shared/components/dialogs';
import { useTranslation } from '../../../../../core/i18n';
import type { PlannerParticipantVM } from '../../types';

interface RemoveEntryDialogProps {
  isOpen: boolean;
  participants: PlannerParticipantVM[];
  onClose: () => void;
  onConfirm: (entryId: string) => void;
  isPending?: boolean;
}

export const RemoveEntryDialog: React.FC<RemoveEntryDialogProps> = ({
  isOpen,
  participants,
  onClose,
  onConfirm,
  isPending = false,
}) => {
  const { t } = useTranslation();
  const [selectedEntryId, setSelectedEntryId] = React.useState<string>('');

  React.useEffect(() => {
    if (isOpen) {
      setSelectedEntryId('');
    }
  }, [isOpen]);

  const handleConfirm = React.useCallback(() => {
    if (selectedEntryId) {
      onConfirm(selectedEntryId);
      onClose();
    }
  }, [selectedEntryId, onConfirm, onClose]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
    }
  };

  return (
    <ConfirmDialog
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={t('recipes.planner.meal.dialogs.removeEntry.title')}
      description={t('recipes.planner.meal.dialogs.removeEntry.description')}
      cancelText={t('recipes.planner.meal.dialogs.removeEntry.cancel')}
      confirmText={t('recipes.planner.meal.dialogs.removeEntry.confirm')}
      confirmPendingText={t('recipes.planner.meal.dialogs.removeEntry.confirmPending')}
      onConfirm={handleConfirm}
      isPending={isPending}
      isConfirmDisabled={!selectedEntryId}
    >
      <VStack gap={2}>
        <Label htmlFor="participant-select">
          {t('recipes.planner.meal.dialogs.removeEntry.participantLabel')}
        </Label>
        <Select
          value={selectedEntryId}
          onValueChange={setSelectedEntryId}
          disabled={isPending}
        >
          <SelectTrigger id="participant-select">
            <SelectValue
              placeholder={t('recipes.planner.meal.dialogs.removeEntry.participantPlaceholder')}
            />
          </SelectTrigger>
          <SelectContent>
            {participants.map((participant) => (
              <SelectItem key={participant.entryId} value={participant.entryId}>
                {participant.displayName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </VStack>
    </ConfirmDialog>
  );
};
