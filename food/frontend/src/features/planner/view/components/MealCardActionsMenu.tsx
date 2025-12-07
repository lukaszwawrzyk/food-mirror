import React from 'react';
import { MoreVertical, SplitIcon, ScaleIcon, Trash2Icon, UserMinusIcon, AlertTriangleIcon, PencilIcon, ArrowRightLeftIcon } from 'lucide-react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import { Button } from '../../../../shared/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../../shared/components/ui/dropdown-menu';
import { useTranslation } from '../../../../core/i18n';
import { usePlannerModals } from '../contexts/PlannerModalsContext';
import type { PlannerMealVM } from '../types';
import type { PlannerSearchState } from '../../shared/utils/searchParams';

interface MealCardActionsMenuProps {
  meal: PlannerMealVM;
  date: string;
  slotId: string;
}

type ModalType = 'split' | 'delete' | 'deleteAll' | 'remove' | 'adjustPortions' | 'move';

export const MealCardActionsMenu: React.FC<MealCardActionsMenuProps> = ({
  meal,
  date,
  slotId,
}) => {
  const { t } = useTranslation();
  const { openModal } = usePlannerModals();
  const navigate = useNavigate();
  const plannerSearch = useSearch({ from: '/planner' }) as PlannerSearchState;
  const [dropdownOpen, setDropdownOpen] = React.useState(false);

  const handleOpenModal = React.useCallback((type: ModalType) => {
    openModal(type, meal, date, slotId);
    setDropdownOpen(false);
  }, [openModal, meal, date, slotId]);

  const handleEditIngredients = React.useCallback(() => {
    setDropdownOpen(false);
    void navigate({
      to: '/planner/recipes/$recipeId/edit',
      params: { recipeId: meal.recipeId },
      search: () => ({
        from_date: plannerSearch.from_date,
        to_date: plannerSearch.to_date,
      }),
    });
  }, [navigate, meal.recipeId, plannerSearch.from_date, plannerSearch.to_date]);

  return (
    <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="h-6 w-6"
          aria-label={t('recipes.planner.meal.actions.menuAria', { name: meal.recipeName })}
          onPointerDown={(event) => {
            event.stopPropagation();
          }}
          onClick={(event) => {
            event.stopPropagation();
          }}
        >
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {meal.participants.length > 1 && (
          <DropdownMenuItem onSelect={() => handleOpenModal('split')}>
            <SplitIcon className="mr-2 h-4 w-4" aria-hidden="true" />
            {t('recipes.planner.meal.actions.split')}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={handleEditIngredients}>
          <PencilIcon className="mr-2 h-4 w-4" aria-hidden="true" />
          {t('recipes.planner.meal.actions.editIngredients')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => handleOpenModal('adjustPortions')}>
          <ScaleIcon className="mr-2 h-4 w-4" aria-hidden="true" />
          {t('recipes.planner.meal.actions.adjustPortions')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => handleOpenModal('move')}>
          <ArrowRightLeftIcon className="mr-2 h-4 w-4" aria-hidden="true" />
          {t('recipes.planner.meal.actions.move')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {meal.participants.length > 1 && (
          <DropdownMenuItem onSelect={() => handleOpenModal('remove')}>
            <UserMinusIcon className="mr-2 h-4 w-4" aria-hidden="true" />
            {t('recipes.planner.meal.actions.removeEntry')}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          onSelect={() => handleOpenModal('delete')}
          variant="destructive"
        >
          <Trash2Icon className="mr-2 h-4 w-4" aria-hidden="true" />
          {t('recipes.planner.meal.actions.deleteMealInCell')}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => handleOpenModal('deleteAll')}
          variant="destructive"
        >
          <AlertTriangleIcon className="mr-2 h-4 w-4" aria-hidden="true" />
          {t('recipes.planner.meal.actions.deleteAllOccurrences')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
