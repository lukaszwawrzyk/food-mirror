import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { parseISO, isAfter, isBefore, isEqual } from 'date-fns';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type { DateRange } from '../../../../api/gen/types.gen';
import { useTranslation } from '../../../../core/i18n';
import { Form } from '../../../../shared/components/ui/form';
import { Button } from '../../../../shared/components/ui/button';
import { VStack } from '../../../../shared/components/layout';
import { CarryOverSwitch } from './CarryOverSwitch';
import { DateRangePicker, type DateRangePickerValue } from './DateRangePicker';
import { UnpurchasedPreview } from './UnpurchasedPreview';
import type { CreateShoppingListFormValues, UnpurchasedItemVM } from '../shared';

interface CreateShoppingListFormProps {
  initialRange?: DateRange;
  initialCarry?: boolean;
  unpurchased: UnpurchasedItemVM[];
  pending: boolean;
  onSubmit: (values: CreateShoppingListFormValues) => Promise<void> | void;
  onCancel: () => void;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isIsoDate = (value: string): boolean => ISO_DATE_PATTERN.test(value);

const compareDates = (from: string, to: string): number | null => {
  if (!isIsoDate(from) || !isIsoDate(to)) {
    return null;
  }

  try {
    const start = parseISO(from);
    const end = parseISO(to);

    if (isEqual(start, end)) {
      return 0;
    }

    if (isAfter(start, end)) {
      return 1;
    }

    if (isBefore(start, end)) {
      return -1;
    }
  } catch {
    return null;
  }

  return null;
};

const createSchema = (t: ReturnType<typeof useTranslation>['t']) =>
  z
    .object({
      from: z
        .string()
        .min(1, t('shopping.latest.create.validation.fromRequired'))
        .refine((value) => (value.trim().length === 0 ? false : isIsoDate(value)), {
          message: t('shopping.latest.create.validation.fromInvalid'),
        }),
      to: z
        .string()
        .min(1, t('shopping.latest.create.validation.toRequired'))
        .refine((value) => (value.trim().length === 0 ? false : isIsoDate(value)), {
          message: t('shopping.latest.create.validation.toInvalid'),
        }),
      carryOver: z.boolean(),
    })
    .superRefine((values, ctx) => {
      const comparison = compareDates(values.from, values.to);
      if (comparison === null) {
        return;
      }

      if (comparison === 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['to'],
          message: t('shopping.latest.create.validation.rangeOrder'),
        });
      }
    });

export const CreateShoppingListForm: React.FC<CreateShoppingListFormProps> = ({
  initialRange,
  initialCarry = false,
  unpurchased,
  pending,
  onSubmit,
  onCancel,
}) => {
  const { t } = useTranslation();
  const schema = React.useMemo(() => createSchema(t), [t]);
  const resolver = React.useMemo(() => zodResolver(schema), [schema]);

  const form = useForm<CreateShoppingListFormValues>({
    resolver,
    defaultValues: {
      from: initialRange?.startDate ?? '',
      to: initialRange?.endDate ?? '',
      carryOver: initialCarry,
    },
    mode: 'onSubmit',
  });

  const [fromValue, toValue] = form.watch(['from', 'to']);
  const rangeValue = React.useMemo<DateRangePickerValue>(
    () => ({
      from: fromValue ?? '',
      to: toValue ?? '',
    }),
    [fromValue, toValue],
  );

  const canCarryOver = unpurchased.length > 0;

  React.useEffect(() => {
    if (form.formState.isDirty) {
      return;
    }

    form.reset({
      from: initialRange?.startDate ?? '',
      to: initialRange?.endDate ?? '',
      carryOver: initialCarry,
    });
  }, [form, initialCarry, initialRange?.endDate, initialRange?.startDate]);

  React.useEffect(() => {
    if (canCarryOver) {
      return;
    }

    form.setValue('carryOver', false, { shouldDirty: false, shouldValidate: false });
  }, [canCarryOver, form]);

  const handleRangeChange = React.useCallback(
    (value: DateRangePickerValue) => {
      form.setValue('from', value.from, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
      form.setValue('to', value.to, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
    },
    [form],
  );

  const handleCarryOverChange = React.useCallback(
    (next: boolean) => {
      form.setValue('carryOver', next, { shouldDirty: true });
    },
    [form],
  );

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch {
      // Errors handled by parent (toast / navigation).
    }
  });

  const fromError = form.formState.errors.from?.message;
  const toError = form.formState.errors.to?.message;

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-6">
        <VStack>
          <DateRangePicker
            value={rangeValue}
            onChange={handleRangeChange}
            disabled={pending}
          />
          {(fromError || toError) && (
            <div className="space-y-1 text-sm text-destructive">
              {fromError ? <p>{fromError}</p> : null}
              {toError ? <p>{toError}</p> : null}
            </div>
          )}
        </VStack>

        <CarryOverSwitch
          checked={form.watch('carryOver')}
          onCheckedChange={handleCarryOverChange}
          label={t('shopping.latest.create.carryOver.label')}
          description={t('shopping.latest.create.carryOver.description')}
          disabledDescription={t('shopping.latest.create.carryOver.disabledDescription')}
          disabled={pending || !canCarryOver}
        />

        <UnpurchasedPreview
          items={unpurchased}
          emptyLabel={t('shopping.latest.create.preview.empty')}
          unknownProductLabel={t('shopping.latest.create.preview.unknownProduct')}
        />

        <div className="mt-auto flex flex-col gap-2 sm:flex-row-reverse sm:justify-end">
          <Button type="submit" disabled={pending} className="sm:w-auto">
            {pending
              ? t('shopping.latest.create.actions.submitPending')
              : t('shopping.latest.create.actions.submit')}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={pending}
            className="sm:w-auto"
          >
            {t('shopping.latest.create.actions.cancel')}
          </Button>
        </div>
      </form>
    </Form>
  );
};
