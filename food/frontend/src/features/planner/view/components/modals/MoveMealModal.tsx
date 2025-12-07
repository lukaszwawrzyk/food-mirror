import React from 'react';
import { Dialog, DialogHeader, DialogTitle, DialogFooter } from '../../../../../shared/components/ui/dialog';
import { Button } from '../../../../../shared/components/ui/button';
import { useTranslation } from '../../../../../core/i18n';
import { PlacementSelectorView } from '../../../meal/components/PlacementSelectorView';
import { useMoveTile } from '../../dnd/hooks/useMoveTile';
import { useApiErrorHandler } from '../../../../../shared/errors/useApiErrorHandler';
import { ModalSurface } from '../../../../../shared/components/layout/Modal';
import type { CellCoord } from '../../../../../api/gen/types.gen';
import type { PlannerDayVM, PlannerSlotVM, PlannerMealVM } from '../../types';

interface MoveMealModalProps {
  isOpen: boolean;
  meal: PlannerMealVM;
  date: string;
  slotId: string;
  days: PlannerDayVM[];
  slots: PlannerSlotVM[];
  onClose: () => void;
}

export const MoveMealModal: React.FC<MoveMealModalProps> = ({
  isOpen,
  meal,
  date,
  slotId,
  days,
  slots,
  onClose,
}) => {
  const { t } = useTranslation();
  const moveTileMutation = useMoveTile();
  const handleApiError = useApiErrorHandler();

  const [selectedCells, setSelectedCells] = React.useState<CellCoord[]>([]);

  React.useEffect(() => {
    if (isOpen) {
      // Pre-select current position
      setSelectedCells([{ date, slotId }]);
    }
  }, [isOpen, date, slotId]);

  const handleSave = async () => {
    if (selectedCells.length === 0) return;

    try {
      const targetCell = selectedCells[0];

      // Don't allow moving to the same cell
      if (targetCell.date === date && targetCell.slotId === slotId) {
        onClose();
        return;
      }

      await moveTileMutation.mutateAsync({
        sourceTile: {
          cell: { date, slotId },
          recipeId: meal.recipeId,
        },
        targetCell,
      });

      onClose();
    } catch (error) {
      handleApiError(error);
    }
  };

  const isValid = selectedCells.length > 0;
  const isPending = moveTileMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <ModalSurface>
        <DialogHeader>
          <DialogTitle>{t('recipes.planner.editModals.moveMeal.title')}</DialogTitle>
        </DialogHeader>

        <PlacementSelectorView
          days={days}
          slots={slots}
          selectedCells={selectedCells}
          autoPlaceEnabled={false}
          onCellsChange={setSelectedCells}
          onAutoPlaceChange={() => {}}
          showAutoPlace={false}
          singleSelection={true}
        />

        <DialogFooter className="mt-auto pt-2 sm:pt-0">
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            {t('recipes.planner.wizard.actions.cancel')}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!isValid || isPending}
          >
            {isPending
              ? t('recipes.planner.wizard.actions.save')
              : t('recipes.planner.wizard.actions.save')}
          </Button>
        </DialogFooter>
      </ModalSurface>
    </Dialog>
  );
};
