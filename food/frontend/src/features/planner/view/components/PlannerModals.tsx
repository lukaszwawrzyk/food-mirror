import React from 'react';
import { usePlannerModals } from '../contexts/PlannerModalsContext';
import { SplitMealDialog } from './dialogs/SplitMealDialog';
import { DeleteMealDialog } from './dialogs/DeleteMealDialog';
import { RemoveEntryDialog } from './dialogs/RemoveEntryDialog';
import { AdjustPortionsModal } from './modals/AdjustPortionsModal';
import { MoveMealModal } from './modals/MoveMealModal';
import { useMealActions } from '../hooks/useMealActions';
import { useModalState } from '../contexts/ModalStateContext';
import type { PlannerDayVM, PlannerSlotVM } from '../types';
import type { UserView } from '../../../../api/gen/types.gen';

interface PlannerModalsProps {
  users: UserView[];
  days: PlannerDayVM[];
  slots: PlannerSlotVM[];
}

export const PlannerModals: React.FC<PlannerModalsProps> = ({ users, days, slots }) => {
  const { modalState, closeModal } = usePlannerModals();
  const mealActions = useMealActions();
  const { setModalOpen } = useModalState();

  // Update global modal state when large modals open
  React.useEffect(() => {
    const isLargeModalOpen = modalState.type === 'adjustPortions' || modalState.type === 'move';
    setModalOpen(isLargeModalOpen);
  }, [modalState.type, setModalOpen]);

  const handleSplitMeal = React.useCallback(() => {
    if (!modalState.meal) return;
    const firstEntry = modalState.meal.participants[0];
    if (firstEntry) {
      mealActions.splitMeal.mutate(firstEntry.entryId, {
        onSuccess: closeModal,
      });
    }
  }, [modalState.meal, mealActions.splitMeal, closeModal]);

  const handleDeleteMeal = React.useCallback(() => {
    if (!modalState.meal || !modalState.date || !modalState.slotId) return;
    mealActions.deleteMealInCell.mutate(
      { recipeId: modalState.meal.recipeId, date: modalState.date, slotId: modalState.slotId },
      { onSuccess: closeModal },
    );
  }, [modalState.meal, modalState.date, modalState.slotId, mealActions.deleteMealInCell, closeModal]);

  const handleDeleteAllOccurrences = React.useCallback(() => {
    if (!modalState.meal) return;
    mealActions.deleteAllOccurrences.mutate(modalState.meal.recipeId, {
      onSuccess: closeModal,
    });
  }, [modalState.meal, mealActions.deleteAllOccurrences, closeModal]);

  const handleRemoveEntry = React.useCallback(
    (entryId: string) => {
      mealActions.removeEntry.mutate(entryId, {
        onSuccess: closeModal,
      });
    },
    [mealActions.removeEntry, closeModal],
  );

  if (!modalState.meal) return null;

  return (
    <>
      <SplitMealDialog
        isOpen={modalState.type === 'split'}
        onClose={closeModal}
        onConfirm={handleSplitMeal}
        isPending={mealActions.splitMeal.isPending}
      />

      <DeleteMealDialog
        isOpen={modalState.type === 'delete'}
        mealName={modalState.meal.recipeName}
        onClose={closeModal}
        onConfirm={handleDeleteMeal}
        isPending={mealActions.deleteMealInCell.isPending}
        translationKey="deleteMealInCell"
      />

      <DeleteMealDialog
        isOpen={modalState.type === 'deleteAll'}
        mealName={modalState.meal.recipeName}
        onClose={closeModal}
        onConfirm={handleDeleteAllOccurrences}
        isPending={mealActions.deleteAllOccurrences.isPending}
        translationKey="deleteAllOccurrences"
      />

      <RemoveEntryDialog
        isOpen={modalState.type === 'remove'}
        participants={modalState.meal.participants}
        onClose={closeModal}
        onConfirm={handleRemoveEntry}
        isPending={mealActions.removeEntry.isPending}
      />

      <AdjustPortionsModal
        isOpen={modalState.type === 'adjustPortions'}
        meal={modalState.meal}
        users={users}
        onClose={closeModal}
      />

      <MoveMealModal
        isOpen={modalState.type === 'move'}
        meal={modalState.meal}
        date={modalState.date!}
        slotId={modalState.slotId!}
        days={days}
        slots={slots}
        onClose={closeModal}
      />
    </>
  );
};

