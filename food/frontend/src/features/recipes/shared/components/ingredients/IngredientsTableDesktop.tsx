import React from 'react';
import { Trash2Icon, MoreVertical } from 'lucide-react';
import type { UseFormReturn, FieldArrayWithId } from 'react-hook-form';

import type { ProductOutput } from '../../../../../api/gen/types.gen';
import { useTranslation } from '../../../../../core/i18n';
import { HStack, VStack, Grid } from '../../../../../shared/components/layout';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '../../../../../shared/components/ui/form';
import { Input } from '../../../../../shared/components/ui/input';
import { IconActionButton } from '../../../../../shared/components/ui';
import { NutrientDisplay, caloriesFormatter, macroFormatter } from '../../../../../features/nutrients';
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
import { EmptyState } from '../../../../../shared/components/feedback/EmptyState';
import { IngredientsSummary } from './IngredientsSummary';
import {
  useUnitTypes,
  formatInputValue,
  GRAMS_SELECTION,
  buildUnitSelectionValue,
  parseUnitSelectionValue,
} from '../../../../../features/units';

interface IngredientsTableDesktopProps {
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

export const IngredientsTableDesktop: React.FC<IngredientsTableDesktopProps> = ({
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
    <VStack>
      {/* Header */}
      <Grid className="grid-cols-[minmax(200px,1fr)_80px_180px_90px_80px_80px_80px_40px] px-4 py-2 text-sm font-medium text-muted-foreground border-b">
        <div>{t('recipes.templates.form.ingredients.table.headers.product')}</div>
        <div>{t('recipes.templates.form.ingredients.table.headers.quantity')}</div>
        <div>{t('recipes.templates.form.ingredients.table.headers.unit')}</div>
        <div className="text-right">
          {t('recipes.templates.form.ingredients.table.headers.calories')}
        </div>
        <div className="text-right">
          {t('recipes.templates.form.ingredients.table.headers.protein')}
        </div>
        <div className="text-right">
          {t('recipes.templates.form.ingredients.table.headers.fat')}
        </div>
        <div className="text-right">
          {t('recipes.templates.form.ingredients.table.headers.carbs')}
        </div>
        <div></div>
      </Grid>

      {/* Empty state */}
      {ingredientFields.length === 0 && (
        <EmptyState
          variant="bordered"
          title={t('recipes.templates.form.ingredients.table.empty')}
        />
      )}

      {/* Rows */}
      {ingredientFields.map((field, index) => {
        const productId = form.watch(`ingredients.${index}.productId`);
        const productName = form.watch(`ingredients.${index}.productName`);
        const ingredient = form.watch(`ingredients.${index}`);
        const product = productId ? productsMap.get(productId) ?? null : null;
        const nutrients = computeIngredientNutrients(ingredient, product, portionCount);

        const availableUnits = product?.units?.allUnits ?? [];

        return (
          <Grid
            key={field.id}
            className="grid-cols-[minmax(200px,1fr)_80px_180px_90px_80px_80px_80px_40px] px-4 items-center"
          >
            {/* Product */}
            <FormField
              control={form.control}
              name={`ingredients.${index}.productId`}
              render={({ field: productField }) => (
                <FormItem>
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

            {/* Quantity */}
            <FormField
              control={form.control}
              name={`ingredients.${index}.quantity`}
              render={({ field: quantityField }) => (
                <FormItem>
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
                <FormItem>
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
                      <SelectTrigger className="min-w-[180px] whitespace-nowrap">
                        <SelectValue placeholder={t('recipes.templates.form.ingredients.gramUnitLabel')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={GRAMS_SELECTION}>
                          {t('recipes.templates.form.ingredients.gramUnitLabel')}
                        </SelectItem>
                        {availableUnits.map((u) => {
                          const type = unitTypes?.find(t => t.id === u.unitTypeId);
                          const compositeKey = buildUnitSelectionValue(u.unitTypeId, u.gramsPerUnit);
                          return (
                            <SelectItem key={compositeKey} value={compositeKey}>
                              <span className="flex items-center gap-2 whitespace-nowrap">
                                <span>{type?.name}</span>
                                <span className="text-xs text-muted-foreground">({u.gramsPerUnit} g)</span>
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

            {/* Calories */}
            <NutrientDisplay
              value={nutrients ? caloriesFormatter.format(nutrients.kcal) : '-'}
              unit={nutrients ? 'kcal' : undefined}
            />

            {/* Protein */}
            <NutrientDisplay
              value={nutrients ? macroFormatter.format(nutrients.protein) : '-'}
              unit={nutrients ? 'g' : undefined}
            />

            {/* Fat */}
            <NutrientDisplay
              value={nutrients ? macroFormatter.format(nutrients.fat) : '-'}
              unit={nutrients ? 'g' : undefined}
            />

            {/* Carbs */}
            <NutrientDisplay
              value={nutrients ? macroFormatter.format(nutrients.carbs) : '-'}
              unit={nutrients ? 'g' : undefined}
            />

            {/* Actions */}
            <HStack className="items-center justify-center">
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
            </HStack>
          </Grid>
        );
      })}

      {/* Summary */}
      {ingredientFields.length > 0 && (
        <IngredientsSummary
          variant="table"
          totalKcal={nutrientSummary.kcal}
          totalProtein={nutrientSummary.protein}
          totalFat={nutrientSummary.fat}
          totalCarbs={nutrientSummary.carbs}
          gridTemplate="grid-cols-[minmax(200px,1fr)_80px_180px_90px_80px_80px_80px_40px]"
          leadingPlaceholders={3}
          trailingPlaceholders={1}
          portionCount={portionCount}
          showPortionInfo
        />
      )}
    </VStack>
  );
};
