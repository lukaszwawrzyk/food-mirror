import React from 'react';
import { Dialog, DialogHeader, DialogTitle, DialogFooter } from '../../../../../shared/components/ui/dialog';
import { Button } from '../../../../../shared/components/ui/button';
import { VStack } from '../../../../../shared/components/layout';
import { useTranslation } from '../../../../../core/i18n';
import { PortionsEditorView } from '../../../meal/components/PortionsEditorView';
import { useMealActions } from '../../hooks/useMealActions';
import { ModalSurface } from '../../../../../shared/components/layout/Modal';
import type { ParticipantPortion, UserView } from '../../../../../api/gen/types.gen';
import type { PlannerMealVM } from '../../types';

interface AdjustPortionsModalProps {
  isOpen: boolean;
  meal: PlannerMealVM;
  users: UserView[];
  onClose: () => void;
}

export const AdjustPortionsModal: React.FC<AdjustPortionsModalProps> = ({
  isOpen,
  meal,
  users,
  onClose,
}) => {
  const { t } = useTranslation();
  const mealActions = useMealActions();

  const [formParticipants, setFormParticipants] = React.useState<ParticipantPortion[]>([]);
  const [pendingParticipants, setPendingParticipants] = React.useState<ParticipantPortion[]>([]);
  const [defaultPortion, setDefaultPortion] = React.useState('1.00');
  const initialPortionsRef = React.useRef<Map<string, number>>(new Map());
  const portionFallback = React.useMemo(() => {
    const parsed = Number.parseFloat(defaultPortion);
    return Number.isFinite(parsed) ? parsed : 1;
  }, [defaultPortion]);

  const parsePortionValue = React.useCallback(
    (value: string | number | null | undefined): number => {
      if (typeof value === 'number') {
        return Number.isFinite(value) ? value : portionFallback;
      }
      const parsed = Number.parseFloat(value ?? '');
      return Number.isFinite(parsed) ? parsed : portionFallback;
    },
    [portionFallback],
  );

  // Filter users to only those in the meal
  const filteredUsers = React.useMemo(
    () => users.filter(user => meal.participants.some(p => p.userId === user.id)),
    [users, meal.participants]
  );

  React.useEffect(() => {
    if (isOpen && meal.participants.length > 0) {
      // Convert current participants to ParticipantPortion format
      const currentParticipants: ParticipantPortion[] = meal.participants.map((participant) => ({
        userId: participant.userId,
        portion: parsePortionValue(participant.portionLabel),
      }));

      initialPortionsRef.current = new Map(
        currentParticipants.map((participant) => [participant.userId, parsePortionValue(participant.portion)]),
      );

      setFormParticipants(currentParticipants);
      setPendingParticipants(currentParticipants);
    }
  }, [isOpen, meal.participants, parsePortionValue, portionFallback]);

  const handleSave = async () => {
    try {
      const nextPortions = new Map(
        pendingParticipants.map((participant) => [
          participant.userId,
          parsePortionValue(participant.portion),
        ]),
      );
      const updates: Array<{ entryId: string; value: number }> = [];

      for (const plannerParticipant of meal.participants) {
        const initialValue = initialPortionsRef.current.get(plannerParticipant.userId) ?? portionFallback;
        const nextValue = nextPortions.get(plannerParticipant.userId) ?? initialValue;
        const difference = Math.abs(nextValue - initialValue);

        if (difference > 0.0001) {
          updates.push({
            entryId: plannerParticipant.entryId,
            value: nextValue,
          });
        }
      }

      if (updates.length === 0) {
        onClose();
        return;
      }

      await Promise.all(
        updates.map((update) =>
          mealActions.adjustPortion.mutateAsync({
            entryId: update.entryId,
            portionSize: update.value.toString(),
          }),
        ),
      );
      onClose();
    } catch (error) {
      // Errors are handled by individual mutations
      console.error('Failed to update portions:', error);
    }
  };

  const isPending = mealActions.adjustPortion.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <ModalSurface>
        <DialogHeader>
          <DialogTitle>{t('recipes.planner.editModals.adjustPortions.title')}</DialogTitle>
        </DialogHeader>

        <VStack>
          <p className="text-sm text-muted-foreground">
            {t('recipes.planner.editor.portions.description', { defaultPortion })}
          </p>

          <PortionsEditorView
            users={filteredUsers}
            initialParticipants={formParticipants}
            defaultPortion={defaultPortion}
            onChange={(newParticipants, newDefaultPortion) => {
              setPendingParticipants(newParticipants);
              setDefaultPortion(newDefaultPortion);
            }}
          />
        </VStack>

        <DialogFooter className="mt-auto pt-2 sm:pt-0">
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            {t('recipes.planner.wizard.actions.cancel')}
          </Button>
          <Button onClick={handleSave} disabled={isPending}>
            {isPending
              ? t('common.loading')
              : t('recipes.planner.wizard.actions.save')}
          </Button>
        </DialogFooter>
      </ModalSurface>
    </Dialog>
  );
};
