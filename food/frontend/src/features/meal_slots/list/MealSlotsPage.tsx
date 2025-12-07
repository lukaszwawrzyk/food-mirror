import React from 'react';
import { Clock3Icon } from 'lucide-react';

import { Page, VStack } from '../../../shared/components/layout';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { Alert, AlertDescription, AlertTitle } from '../../../shared/components/ui/alert';
import { useTranslation } from '../../../core/i18n';
import { useCreateMealSlot, useDeleteMealSlot, useMealSlots, useUpdateMealSlot } from '../services/mealSlots.queries';
import { AddMealSlotRow } from './components/AddMealSlotRow';
import { MealSlotsTable } from './components/MealSlotsTable';
import type { MealSlot } from '../../../api/gen/types.gen';
import { ConfirmDialog } from '../../../shared/components/dialogs';
import { normalizeTimeValue } from './utils/mealSlotValidation';

export const MealSlotsPage: React.FC = () => {
  const { t } = useTranslation();
  const mealSlotsQuery = useMealSlots();
  const createSlot = useCreateMealSlot();
  const updateSlot = useUpdateMealSlot();
  const deleteSlot = useDeleteMealSlot();

  const slots = React.useMemo(() => mealSlotsQuery.data ?? [], [mealSlotsQuery.data]);

  const nameIndex = React.useMemo(() => {
    const index = new Map<string, string>();
    slots.forEach((slot) => {
      const normalized = slot.name.trim().replace(/\s+/g, ' ').toLowerCase();
      index.set(normalized, slot.id);
    });
    return index;
  }, [slots]);

  const timeIndex = React.useMemo(() => {
    const index = new Map<string, string>();
    slots.forEach((slot) => {
      const normalized = normalizeTimeValue(slot.timeOfDay);
      if (normalized) {
        index.set(normalized, slot.id);
      }
    });
    return index;
  }, [slots]);

  const slotMap = React.useMemo(() => new Map(slots.map((slot) => [slot.id, slot])), [slots]);

  const [pendingUpdateId, setPendingUpdateId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<MealSlot | null>(null);

  const handleCreate = React.useCallback(
    async (payload: { name: string; timeOfDay: string }) => {
      await createSlot.mutateAsync(payload);
    },
    [createSlot],
  );

  const handleUpdate = React.useCallback(
    async (id: string, changes: { name?: string; timeOfDay?: string }) => {
      const slot = slotMap.get(id);
      if (!slot) {
        return;
      }
      setPendingUpdateId(id);
      try {
        await updateSlot.mutateAsync({
          id,
          payload: {
            name: changes.name ?? slot.name,
            timeOfDay: changes.timeOfDay ?? slot.timeOfDay,
          },
        });
      } finally {
        setPendingUpdateId(null);
      }
    },
    [slotMap, updateSlot],
  );

  const handleDelete = React.useCallback(async () => {
    if (!deleteTarget) {
      return;
    }
    await deleteSlot.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  }, [deleteSlot, deleteTarget]);

  return (
    <Page>
      <PageHeader
        title={t('mealSlots.page.title')}
        description={t('mealSlots.page.description')}
        icon={<Clock3Icon className="h-6 w-6" />}
      />

      {mealSlotsQuery.isError ? (
        <Alert variant="destructive">
          <AlertTitle>{t('mealSlots.listError.title')}</AlertTitle>
          <AlertDescription>{t('mealSlots.listError.description')}</AlertDescription>
        </Alert>
      ) : null}

      <VStack gap={4}>
        <AddMealSlotRow
          nameIndex={nameIndex}
          timeIndex={timeIndex}
          isCreating={createSlot.isPending}
          onCreate={handleCreate}
        />

        <MealSlotsTable
          slots={slots}
          isLoading={mealSlotsQuery.isLoading}
          isFetching={mealSlotsQuery.isFetching}
          nameIndex={nameIndex}
          timeIndex={timeIndex}
          pendingUpdateId={pendingUpdateId}
          onUpdate={handleUpdate}
          onDelete={setDeleteTarget}
        />
      </VStack>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
        title={t('mealSlots.delete.title', { name: deleteTarget?.name ?? '' })}
        description={t('mealSlots.delete.description')}
        cancelText={t('mealSlots.delete.cancel')}
        confirmText={t('mealSlots.delete.confirm')}
        confirmPendingText={t('mealSlots.delete.pending')}
        onConfirm={handleDelete}
        isPending={deleteSlot.isPending}
        variant="destructive"
      />
    </Page>
  );
};
