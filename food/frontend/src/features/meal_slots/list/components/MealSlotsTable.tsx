import React from 'react';
import { Clock3Icon, Trash2Icon } from 'lucide-react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../../shared/components/ui/table';
import { Button } from '../../../../shared/components/ui/button';
import { Skeleton } from '../../../../shared/components/ui/skeleton';
import { useTranslation } from '../../../../core/i18n';
import { DataCard, DataCardContent, DataCardHeader } from '../../../../shared/components/cards';
import { EmptyState } from '../../../../shared/components/feedback/EmptyState';
import { EditableTextCell, type InlineEditValidator } from '../../../../shared/components/table';
import { HStack } from '../../../../shared/components/layout';
import type { MealSlot } from '../../../../api/gen/types.gen';
import {
  formatTimeLabel,
  validateMealSlotName,
  validateMealSlotTime,
  type MealSlotValidationError,
} from '../utils/mealSlotValidation';

interface MealSlotsTableProps {
  slots: MealSlot[];
  isLoading: boolean;
  isFetching: boolean;
  nameIndex: Map<string, string>;
  timeIndex: Map<string, string>;
  pendingUpdateId: string | null;
  onUpdate: (id: string, changes: { name?: string; timeOfDay?: string }) => Promise<void>;
  onDelete: (slot: MealSlot) => void;
}

const SKELETON_ROWS = [0, 1, 2];

const getValidationMessage = (
  error: MealSlotValidationError | undefined,
  t: ReturnType<typeof useTranslation>['t'],
) => {
  if (!error) return null;

  const map: Record<MealSlotValidationError, string> = {
    nameRequired: t('mealSlots.edit.validation.nameRequired'),
    timeRequired: t('mealSlots.edit.validation.timeRequired'),
    duplicateName: t('mealSlots.edit.validation.duplicateName'),
    duplicateTime: t('mealSlots.edit.validation.duplicateTime'),
    noChanges: t('mealSlots.edit.validation.noChanges'),
  };

  return map[error] ?? null;
};

export const MealSlotsTable: React.FC<MealSlotsTableProps> = ({
  slots,
  isLoading,
  isFetching,
  nameIndex,
  timeIndex,
  pendingUpdateId,
  onUpdate,
  onDelete,
}) => {
  const { t } = useTranslation();

  const buildNameValidator = React.useCallback(
    (slotId: string): InlineEditValidator =>
      (value, initialValue) => {
        const validation = validateMealSlotName(value, nameIndex, { currentId: slotId, initialValue });
        return {
          isValid: validation.isValid,
          normalizedValue: validation.normalizedValue ?? value.trim(),
          errorMessage: getValidationMessage(validation.error, t),
        };
      },
    [nameIndex, t],
  );

  const buildTimeValidator = React.useCallback(
    (slotId: string): InlineEditValidator =>
      (value, initialValue) => {
        const validation = validateMealSlotTime(value, timeIndex, { currentId: slotId, initialValue });
        return {
          isValid: validation.isValid,
          normalizedValue: validation.normalizedValue ?? value.trim(),
          errorMessage: getValidationMessage(validation.error, t),
        };
      },
    [timeIndex, t],
  );

  const showEmptyState = !isLoading && slots.length === 0;

  return (
    <DataCard>
      <DataCardHeader
        title={
          <HStack gap={2} className="text-foreground">
            <Clock3Icon className="h-5 w-5" />
            <span>{t('mealSlots.table.caption')}</span>
          </HStack>
        }
        loading={isFetching}
      />
      <DataCardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-1/2">{t('mealSlots.table.columns.name')}</TableHead>
              <TableHead className="w-1/3">{t('mealSlots.table.columns.time')}</TableHead>
              <TableHead className="w-16 text-right">
                <span className="sr-only">{t('mealSlots.table.columns.actions')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading
              ? SKELETON_ROWS.map((key) => (
                  <TableRow key={key}>
                    <TableCell>
                      <Skeleton className="h-5 w-2/3" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-1/3" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Skeleton className="ml-auto h-5 w-8" />
                    </TableCell>
                  </TableRow>
                ))
              : null}

            {showEmptyState ? (
              <TableRow>
                <TableCell colSpan={3} className="p-0">
                  <EmptyState
                    title={t('mealSlots.table.emptyState.title')}
                    description={t('mealSlots.table.emptyState.description')}
                    maxWidth="md"
                  />
                </TableCell>
              </TableRow>
            ) : null}

            {!isLoading && !showEmptyState
              ? slots.map((slot) => (
                  <TableRow key={slot.id}>
                    <TableCell>
                      <EditableTextCell
                        id={slot.id}
                        value={slot.name}
                        isSaving={pendingUpdateId === slot.id}
                        onSave={(id, name) => onUpdate(id, { name })}
                        validate={buildNameValidator(slot.id)}
                        duplicateErrorMessage={t('mealSlots.edit.validation.duplicateName')}
                        ariaLabel={t('mealSlots.table.editNameAria', { name: slot.name })}
                      />
                    </TableCell>
                    <TableCell>
                      <EditableTextCell
                        id={`${slot.id}-time`}
                        value={formatTimeLabel(slot.timeOfDay)}
                        displayValue={formatTimeLabel(slot.timeOfDay)}
                        isSaving={pendingUpdateId === slot.id}
                        onSave={(_id, timeOfDay) => onUpdate(slot.id, { timeOfDay })}
                        validate={buildTimeValidator(slot.id)}
                        duplicateErrorMessage={t('mealSlots.edit.validation.duplicateTime')}
                        inputType="time"
                        inputProps={{ step: 300 }}
                        ariaLabel={t('mealSlots.table.editTimeAria', { name: slot.name })}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <HStack justify="end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onDelete(slot)}
                          aria-label={t('mealSlots.table.actions.deleteAria', { name: slot.name })}
                        >
                          <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </HStack>
                    </TableCell>
                  </TableRow>
                ))
              : null}
          </TableBody>
        </Table>
      </DataCardContent>
    </DataCard>
  );
};
