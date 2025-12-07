import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { useTranslation } from '../../../../core/i18n';
import { useApiErrorToast } from '../../../../shared/errors/useApiErrorToast';
import * as mealActionsApi from '../../meal/services/mealActions.api';

export const useMealActions = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const apiErrorToast = useApiErrorToast();

  const removeEntryMutation = useMutation({
    mutationFn: (entryId: string) => mealActionsApi.removeEntry(entryId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['planner'] });
      void queryClient.invalidateQueries({ queryKey: ['eating-plan-templates'] });
      toast.success(t('recipes.planner.meal.dialogs.removeEntry.success'));
    },
    onError: apiErrorToast,
  });

  const adjustPortionMutation = useMutation({
    mutationFn: ({ entryId, portionSize }: { entryId: string; portionSize: string }) =>
      mealActionsApi.adjustPortion(entryId, portionSize),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['planner'] });
      void queryClient.invalidateQueries({ queryKey: ['eating-plan-templates'] });
      toast.success(t('recipes.planner.meal.dialogs.adjustPortion.success'));
    },
    onError: apiErrorToast,
  });

  const splitMealMutation = useMutation({
    mutationFn: (entryId: string) => mealActionsApi.splitMeal(entryId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['planner'] });
      void queryClient.invalidateQueries({ queryKey: ['eating-plan-templates'] });
      toast.success(t('recipes.planner.meal.dialogs.split.success'));
    },
    onError: apiErrorToast,
  });

  const deleteMealInCellMutation = useMutation({
    mutationFn: ({ recipeId, date, slotId }: { recipeId: string; date: string; slotId: string }) =>
      mealActionsApi.deleteMealInCell(recipeId, date, slotId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['planner'] });
      void queryClient.invalidateQueries({ queryKey: ['eating-plan-templates'] });
      toast.success(t('recipes.planner.meal.dialogs.deleteMealInCell.success'));
    },
    onError: apiErrorToast,
  });

  const deleteAllOccurrencesMutation = useMutation({
    mutationFn: (recipeId: string) => mealActionsApi.deleteAllOccurrences(recipeId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['planner'] });
      void queryClient.invalidateQueries({ queryKey: ['eating-plan-templates'] });
      toast.success(t('recipes.planner.meal.dialogs.deleteAllOccurrences.success'));
    },
    onError: apiErrorToast,
  });

  return {
    removeEntry: removeEntryMutation,
    adjustPortion: adjustPortionMutation,
    splitMeal: splitMealMutation,
    deleteMealInCell: deleteMealInCellMutation,
    deleteAllOccurrences: deleteAllOccurrencesMutation,
  };
};
