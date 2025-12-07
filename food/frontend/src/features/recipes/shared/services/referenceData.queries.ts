import { useQuery } from '@tanstack/react-query';

import type { MealSlot, UserView } from '../../../../api/gen/types.gen';
import { mealSlotsQueryKey } from '../../../meal_slots/services/mealSlots.queries';
import { listMealSlots, listUsers } from './referenceData.api';

export const useMealSlotsQuery = () =>
  useQuery<MealSlot[]>({
    queryKey: mealSlotsQueryKey,
    queryFn: () => listMealSlots(),
    staleTime: 60 * 60 * 1000,
  });

export const useUsersQuery = () =>
  useQuery<UserView[]>({
    queryKey: ['users'],
    queryFn: () => listUsers(),
    staleTime: 60 * 60 * 1000,
  });
