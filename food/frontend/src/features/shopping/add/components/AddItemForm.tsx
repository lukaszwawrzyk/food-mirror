import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../../../../shared/components/ui/form';
import { Button } from '../../../../shared/components/ui/button';
import { useTranslation } from '../../../../core/i18n';
import {
  GRAMS_SELECTION,
  buildUnitSelectionValue,
  parseUnitSelectionValue,
  normalizeUnitOptions,
  normalizeDecimalInput,
  parseDecimalInput,
  type UnitOption,
} from '../../../units';
import { ProductComboboxWithCreate } from './ProductComboboxWithCreate';
import {
  createDefaultFormValues,
  type AddItemFormValues,
  type AddItemMode,
  type ProductOptionVM,
} from '../shared/types';
import { useShoppingUnitSelection, QuantityUnitEditor } from '../../shared';

const gramsUpperBound = 100_000;

interface AddItemFormProps {
  pending: boolean;
  onSubmit: (values: AddItemFormValues) => Promise<void> | void;
  onCancel: () => void;
  disabled?: boolean;
  existingProductIds?: Set<string>;
}

const createSchema = (t: ReturnType<typeof useTranslation>['t']) =>
  z
    .object({
      mode: z.custom<AddItemMode>((value) => value === 'product' || value === 'uncatalogued'),
      product: z
        .object({
          id: z.string(),
          name: z.string(),
        })
        .nullable(),
      rawText: z.string(),
      quantity: z.string(),
      unitSelection: z.string(),
    })
    .superRefine((values, ctx) => {
      if (values.mode === 'product') {
        if (!values.product) {
          ctx.addIssue({
            path: ['product'],
            code: z.ZodIssueCode.custom,
            message: t('shopping.latest.add.validation.productRequired'),
          });
        }
      } else {
        if (values.rawText.trim().length === 0) {
          ctx.addIssue({
            path: ['product'],
            code: z.ZodIssueCode.custom,
            message: t('shopping.latest.add.validation.rawTextRequired'),
          });
        }
      }

      const normalizedQuantity = normalizeDecimalInput(values.quantity);
      const quantityValue = parseDecimalInput(normalizedQuantity);
      const hasInput = normalizedQuantity.trim().length > 0;
      const { gramsPerUnit } = parseUnitSelectionValue(values.unitSelection || GRAMS_SELECTION);
      const computedGrams = quantityValue == null ? null : quantityValue * gramsPerUnit;

      if (values.mode === 'product') {
        if (quantityValue == null) {
          ctx.addIssue({
            path: ['quantity'],
            code: z.ZodIssueCode.custom,
            message: t('shopping.latest.add.validation.quantityInvalid'),
          });
          return;
        }

        if (quantityValue <= 0) {
          ctx.addIssue({
            path: ['quantity'],
            code: z.ZodIssueCode.custom,
            message: t('shopping.latest.add.validation.quantityRequired'),
          });
        }

        if (computedGrams != null && computedGrams > gramsUpperBound) {
          ctx.addIssue({
            path: ['quantity'],
            code: z.ZodIssueCode.custom,
            message: t('shopping.latest.add.validation.quantityTooHigh'),
          });
        }
      } else if (hasInput) {
        if (quantityValue == null) {
          ctx.addIssue({
            path: ['quantity'],
            code: z.ZodIssueCode.custom,
            message: t('shopping.latest.add.validation.quantityInvalid'),
          });
          return;
        }

        if (quantityValue <= 0) {
          ctx.addIssue({
            path: ['quantity'],
            code: z.ZodIssueCode.custom,
            message: t('shopping.latest.add.validation.quantityRequired'),
          });
        }

        if (computedGrams != null && computedGrams > gramsUpperBound) {
          ctx.addIssue({
            path: ['quantity'],
            code: z.ZodIssueCode.custom,
            message: t('shopping.latest.add.validation.quantityTooHigh'),
          });
        }
      }
    });

export const AddItemForm: React.FC<AddItemFormProps> = ({ pending, onSubmit, onCancel, disabled = false, existingProductIds }) => {
  const { t } = useTranslation();
  const schema = React.useMemo(() => createSchema(t), [t]);

  const form = useForm<AddItemFormValues>({
    resolver: zodResolver(schema),
    defaultValues: createDefaultFormValues(),
    mode: 'onSubmit',
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      const normalizedQuantity = normalizeDecimalInput(values.quantity);
      await onSubmit({
        ...values,
        quantity: normalizedQuantity,
      });
      form.setValue('quantity', normalizedQuantity, { shouldDirty: false, shouldTouch: false });
    } catch {
      // Errors are handled by the caller (toast, inline message, etc.)
    }
  });

  const resolveDefaultUnitSelection = React.useCallback(
    (productOption: ProductOptionVM | null, units: UnitOption[]) => {
      if (!productOption?.source) {
        return GRAMS_SELECTION;
      }

      const shoppingDefault = productOption.source.units?.defaults?.find(
        (assignment) => assignment.scope === 'SHOPPING',
      )?.unit;

      if (shoppingDefault?.unitTypeId) {
        return buildUnitSelectionValue(shoppingDefault.unitTypeId, shoppingDefault.gramsPerUnit);
      }

      if (shoppingDefault && !shoppingDefault.unitTypeId) {
        return GRAMS_SELECTION;
      }

      const firstAvailable = units[0];
      if (firstAvailable) {
        return buildUnitSelectionValue(firstAvailable.unitTypeId, firstAvailable.gramsPerUnit);
      }

      return GRAMS_SELECTION;
    },
    [],
  );

  const handleProductChange = React.useCallback(
    (option: ProductOptionVM | null) => {
      if (!option) {
        form.setValue('product', null, { shouldValidate: false });
        form.setValue('mode', 'product');
        form.setValue('unitSelection', GRAMS_SELECTION, { shouldDirty: false, shouldTouch: false });
        return;
      }

      const units = normalizeUnitOptions(option.source?.units?.allUnits);
      const defaultSelection = resolveDefaultUnitSelection(option, units);

      form.setValue('product', option, { shouldValidate: false });
      form.setValue('mode', 'product');
      form.setValue('rawText', '');
      form.setValue('unitSelection', defaultSelection, { shouldDirty: false, shouldTouch: false });
    },
    [form, resolveDefaultUnitSelection],
  );

  const handleForceCreate = React.useCallback(
    (raw: string) => {
      const option: ProductOptionVM = { id: `uncatalogued:${raw}`, name: raw };
      form.setValue('product', option, { shouldValidate: false });
      form.setValue('mode', 'uncatalogued');
      form.setValue('rawText', raw);
      form.setValue('unitSelection', GRAMS_SELECTION, { shouldDirty: false, shouldTouch: false });
    },
    [form],
  );

  const handleCancel = React.useCallback(() => {
    form.reset(createDefaultFormValues());
    onCancel();
  }, [form, onCancel]);

  const selectedProduct = form.watch('product');
  const selectedUnitSelection = form.watch('unitSelection') || GRAMS_SELECTION;
  const mode = form.watch('mode');

  const availableUnits = useShoppingUnitSelection(
    selectedProduct?.source?.units?.allUnits,
    selectedUnitSelection,
  );

  const unitOptions = React.useMemo(() => {
    return availableUnits.map((unit) => ({
      value: buildUnitSelectionValue(unit.unitTypeId, unit.gramsPerUnit),
      unitTypeId: unit.unitTypeId,
      gramsPerUnit: unit.gramsPerUnit,
    }));
  }, [availableUnits]);

  const defaultUnitSelection = React.useMemo(
    () => resolveDefaultUnitSelection(selectedProduct, availableUnits),
    [availableUnits, resolveDefaultUnitSelection, selectedProduct],
  );

  React.useEffect(() => {
    const targetSelection = mode === 'product' ? defaultUnitSelection : GRAMS_SELECTION;
    if (form.getValues('unitSelection') === targetSelection) {
      return;
    }
    form.setValue('unitSelection', targetSelection, { shouldDirty: false, shouldTouch: false });
  }, [defaultUnitSelection, form, mode]);

  const quantityPlaceholder =
    selectedUnitSelection === GRAMS_SELECTION
      ? t('shopping.latest.add.quantity.placeholder')
      : '0';

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-6">
        <FormField
          control={form.control}
          name="product"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>{t('shopping.latest.add.product.label')}</FormLabel>
              <FormControl>
                <ProductComboboxWithCreate
                  value={field.value}
                  onChange={handleProductChange}
                  onForceCreate={handleForceCreate}
                  disabled={pending || disabled}
                  existingProductIds={existingProductIds}
                />
              </FormControl>
              <FormMessage>{fieldState.error?.message}</FormMessage>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="quantity"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormControl>
                <QuantityUnitEditor
                  quantityValue={field.value}
                  onQuantityChange={(value) => field.onChange(normalizeDecimalInput(value))}
                  onQuantityBlur={field.onBlur}
                  unitSelection={selectedUnitSelection}
                  onUnitChange={(val) => form.setValue('unitSelection', val, { shouldDirty: true })}
                  unitOptions={unitOptions}
                  disabled={pending || disabled || mode === 'uncatalogued'}
                  quantityPlaceholder={quantityPlaceholder}
                />
              </FormControl>
              {fieldState.error?.message && (
                <FormMessage>{fieldState.error.message}</FormMessage>
              )}
            </FormItem>
          )}
        />

        <div className="mt-auto flex flex-col gap-3 pt-2 sm:flex-row-reverse sm:justify-end sm:gap-2 sm:pt-0">
          <Button type="submit" disabled={pending || disabled}>
            {pending
              ? t('shopping.latest.add.submitPending')
              : t('shopping.latest.add.submitLabel')}
          </Button>
          <Button type="button" variant="outline" onClick={handleCancel} disabled={pending}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </Form>
  );
};
