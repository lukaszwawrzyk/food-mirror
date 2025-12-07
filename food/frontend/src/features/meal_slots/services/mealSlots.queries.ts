import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createMealSlot, deleteMealSlot, listMealSlots, updateMealSlot } from './mealSlots.api';
import type { CreateMealSlotRequest, MealSlot, UpdateMealSlotRequest } from '../../../api/gen/types.gen';

export const mealSlotsQueryKey = ['mealSlots'] as const;

export const useMealSlots = () =>
  useQuery({
    queryKey: mealSlotsQueryKey,
    queryFn: listMealSlots,
    staleTime: 30_000,
  });

export const useCreateMealSlot = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateMealSlotRequest) => createMealSlot(payload),
    onSuccess: async (created: MealSlot) => {
      await queryClient.setQueryData<MealSlot[] | undefined>(mealSlotsQueryKey, (existing) =>
        existing ? [...existing, created] : existing,
      );
      await queryClient.invalidateQueries({ queryKey: mealSlotsQueryKey });
    },
  });
};

export const useUpdateMealSlot = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMealSlotRequest }) => updateMealSlot(id, payload),
    onSuccess: async (updated: MealSlot) => {
      await queryClient.setQueryData<MealSlot[] | undefined>(mealSlotsQueryKey, (existing) =>
        existing ? existing.map((slot) => (slot.id === updated.id ? updated : slot)) : existing,
      );
      await queryClient.invalidateQueries({ queryKey: mealSlotsQueryKey });
    },
  });
};

export const useDeleteMealSlot = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteMealSlot(id),
    onSuccess: async (_, id) => {
      queryClient.setQueryData<MealSlot[] | undefined>(mealSlotsQueryKey, (existing) =>
        existing ? existing.filter((slot) => slot.id !== id) : existing,
      );
      await queryClient.invalidateQueries({ queryKey: mealSlotsQueryKey });
    },
  });
};
