import React from 'react';
import { Trash2Icon, MoreVertical } from 'lucide-react';
import type { UseFormReturn, FieldArrayWithId } from 'react-hook-form';

import type { ProductOutput } from '../../../../../api/gen/types.gen';
import { useTranslation } from '../../../../../core/i18n';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '../../../../../shared/components/ui/form';
import { Input } from '../../../../../shared/components/ui/input';
import { IconActionButton } from '../../../../../shared/components/ui';
import { Card } from '../../../../../shared/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../../../shared/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../../shared/components/ui/select';
import { ProductPicker } from '../../../templates/detail/components/ProductPicker';
import {
  computeIngredientNutrients,
  type RecipeFormValues,
  type RecipeNutritionSummary,
} from '../../utils/recipeForm.utils';
import { HStack, VStack } from '../../../../../shared/components/layout';
import { EmptyState } from '../../../../../shared/components/feedback/EmptyState';
import {
  useUnitTypes,
  formatInputValue,
  GRAMS_SELECTION,
  buildUnitSelectionValue,
  parseUnitSelectionValue,
} from '../../../../../features/units';
import { IngredientsSummary } from './IngredientsSummary';

interface IngredientsListMobileProps {
  form: UseFormReturn<RecipeFormValues>;
  ingredientFields: FieldArrayWithId<RecipeFormValues, 'ingredients', 'id'>[];
  productsMap: Map<string, ProductOutput>;
  onProductChange?: (
    index: number,
    product: ProductOutput | null,
    previousId: string | null
  ) => void;
  onRemove: (index: number) => void;
  nutrientSummary: RecipeNutritionSummary;
  portionCount: number;
}

const caloriesFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 0,
});

const macroFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 1,
});

export const IngredientsListMobile: React.FC<IngredientsListMobileProps> = ({
  form,
  ingredientFields,
  productsMap,
  onProductChange,
  onRemove,
  nutrientSummary,
  portionCount,
}) => {
  const { t } = useTranslation();
  const { data: unitTypes } = useUnitTypes();

  const applyDefaultUnit = React.useCallback(
    (index: number, product: ProductOutput | null, productId?: string | null) => {
      const productFromMap = productId ? productsMap.get(productId) ?? null : null;
      const resolvedProduct = product ?? productFromMap;
      if (!resolvedProduct) {
        return;
      }
      const cookingDefault = resolvedProduct.units?.defaults?.find((d) => d.scope === 'COOKING')?.unit;
      const fallbackUnit = resolvedProduct.units?.allUnits?.find((unit) => unit.unitTypeId) ?? null;
      const unit = cookingDefault?.unitTypeId ? cookingDefault : fallbackUnit;

      if (!unit) {
        return;
      }

      form.setValue(`ingredients.${index}.unitTypeId`, unit.unitTypeId ?? null, {
        shouldDirty: true,
        shouldValidate: true,
      });
      form.setValue(`ingredients.${index}.gramsPerUnit`, `${unit.gramsPerUnit ?? '1'}`, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [form, productsMap],
  );

  const handleQuantityBlur = React.useCallback(
    (index: number) => {
      const currentValue = form.getValues(`ingredients.${index}.quantity`);
      if (currentValue) {
        const formatted = formatInputValue(currentValue);
        if (formatted !== currentValue) {
          form.setValue(`ingredients.${index}.quantity`, formatted, {
            shouldDirty: true,
            shouldValidate: true,
          });
        }
      }
    },
    [form]
  );

  React.useEffect(() => {
    ingredientFields.forEach((_, index) => {
      const productId = form.getValues(`ingredients.${index}.productId`);
      const unitTypeId = form.getValues(`ingredients.${index}.unitTypeId`);
      const gramsPerUnit = form.getValues(`ingredients.${index}.gramsPerUnit`);
      const product = productId ? productsMap.get(productId) ?? null : null;
      if (!product) {
        return;
      }
      const cookingDefault = product.units?.defaults?.find((d) => d.scope === 'COOKING')?.unit;
      const fallbackUnit = product.units?.allUnits?.find((unit) => unit.unitTypeId) ?? null;
      const unit = cookingDefault?.unitTypeId ? cookingDefault : fallbackUnit;
      if (!unit) {
        return;
      }
      const nextUnitTypeId = unit.unitTypeId ?? null;
      const nextGramsPerUnit = `${unit.gramsPerUnit ?? '1'}`;
      if (unitTypeId === nextUnitTypeId && gramsPerUnit === nextGramsPerUnit) {
        return;
      }
      if (!unitTypeId || unitTypeId.length === 0 || gramsPerUnit === '1') {
        form.setValue(`ingredients.${index}.unitTypeId`, nextUnitTypeId, {
          shouldDirty: true,
          shouldValidate: false,
        });
        form.setValue(`ingredients.${index}.gramsPerUnit`, nextGramsPerUnit, {
          shouldDirty: true,
          shouldValidate: false,
        });
      }
    });
  }, [form, ingredientFields, productsMap]);

  return (
    <VStack gap={2}>
      {/* Empty state */}
      {ingredientFields.length === 0 && (
        <EmptyState
          variant="bordered"
          title={t('recipes.templates.form.ingredients.table.empty')}
        />
      )}

      {/* Ingredient cards */}
      {ingredientFields.map((field, index) => {
        const productId = form.watch(`ingredients.${index}.productId`);
        const productName = form.watch(`ingredients.${index}.productName`);
        const ingredient = form.watch(`ingredients.${index}`);
        const product = productId ? productsMap.get(productId) ?? null : null;
        const nutrients = computeIngredientNutrients(ingredient, product, portionCount);

        const availableUnits = product?.units?.allUnits ?? [];

        return (
          <Card key={field.id} padding="comfortable" className="relative">
            <VStack gap={2}>
              {/* Overflow menu - absolute top-right */}
              <div className="absolute top-3 right-3">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <IconActionButton
                      type="button"
                      iconSize="md"
                      aria-label={t('recipes.templates.form.ingredients.remove')}
                    >
                      <MoreVertical className="h-4 w-4" aria-hidden="true" />
                    </IconActionButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem
                      onSelect={() => onRemove(index)}
                      variant="destructive"
                    >
                      <Trash2Icon className="mr-2 h-4 w-4" aria-hidden="true" />
                      {t('recipes.templates.form.ingredients.remove')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Product picker - with right padding for overflow menu */}
              <FormField
                control={form.control}
                name={`ingredients.${index}.productId`}
                render={({ field: productField }) => (
                  <FormItem className="pr-8">
                    <FormControl>
                      <ProductPicker
                        selectedProductId={productField.value || null}
                        selectedLabel={productName || undefined}
                        onSelect={(selected) => {
                          const previousId =
                            typeof productField.value === 'string' &&
                              productField.value.length > 0
                              ? productField.value
                              : null;
                          productField.onChange(selected.id);
                          form.setValue(`ingredients.${index}.productName`, selected.name, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                          applyDefaultUnit(index, selected, selected.id);

                          onProductChange?.(index, selected, previousId);
                        }}
                        onClear={() => {
                          const previousId =
                            typeof productField.value === 'string' &&
                              productField.value.length > 0
                              ? productField.value
                              : null;
                          productField.onChange('');
                          form.setValue(`ingredients.${index}.productName`, '', {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                          // Reset to grams (no specific unit type)
                          const { unitTypeId, gramsPerUnit } = parseUnitSelectionValue(GRAMS_SELECTION);
                          form.setValue(`ingredients.${index}.unitTypeId`, unitTypeId);
                          form.setValue(`ingredients.${index}.gramsPerUnit`, String(gramsPerUnit));

                          onProductChange?.(index, null, previousId);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <HStack gap={2}>
                {/* Quantity input */}
                <FormField
                  control={form.control}
                  name={`ingredients.${index}.quantity`}
                  render={({ field: quantityField }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input
                          {...quantityField}
                          inputMode="decimal"
                          placeholder="0"
                          autoComplete="off"
                          onBlur={() => handleQuantityBlur(index)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Unit Selector */}
                <FormField
                  control={form.control}
                  name={`ingredients.${index}.unitTypeId`}
                  render={({ field: unitField }) => (
                    <FormItem className="w-28">
                      <FormControl>
                        <Select
                          value={buildUnitSelectionValue(unitField.value, form.getValues(`ingredients.${index}.gramsPerUnit`))}
                          onValueChange={(val) => {
                            const { unitTypeId, gramsPerUnit } = parseUnitSelectionValue(val);
                            form.setValue(`ingredients.${index}.unitTypeId`, unitTypeId);
                            form.setValue(`ingredients.${index}.gramsPerUnit`, String(gramsPerUnit));
                          }}
                          disabled={!product}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={t('recipes.templates.form.ingredients.gramUnitLabel')} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={GRAMS_SELECTION}>
                              {t('recipes.templates.form.ingredients.gramUnitLabel')}
                            </SelectItem>
                            {availableUnits.map((u) => {
                              const type = unitTypes?.find((t) => t.id === u.unitTypeId);
                              const compositeKey = buildUnitSelectionValue(u.unitTypeId, u.gramsPerUnit);
                              return (
                                <SelectItem key={compositeKey} value={compositeKey}>
                                  <span className="flex flex-col">
                                    <span>{type?.name}</span>
                                    <span className="text-[10px] text-muted-foreground">({u.gramsPerUnit} g)</span>
                                  </span>
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </HStack>

              {/* Nutrients - compact one-liner */}
              {nutrients && (
                <div className="text-sm text-muted-foreground tabular-nums">
                  {caloriesFormatter.format(nutrients.kcal)} kcal · B{' '}
                  {macroFormatter.format(nutrients.protein)}g · T{' '}
                  {macroFormatter.format(nutrients.fat)}g · W{' '}
                  {macroFormatter.format(nutrients.carbs)}g
                </div>
              )}
            </VStack>
          </Card>
        );
      })}

      {/* Summary */}
      {ingredientFields.length > 0 && (
        <IngredientsSummary
          variant="card"
          totalKcal={nutrientSummary.kcal}
          totalProtein={nutrientSummary.protein}
          totalFat={nutrientSummary.fat}
          totalCarbs={nutrientSummary.carbs}
          className="p-4"
        />
      )}
    </VStack>
  );
};
