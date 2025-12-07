import React from 'react';

import type { RecipeIngredientViewOutput } from '../../../../../api/gen/types.gen';
import { useTranslation } from '../../../../../core/i18n';
import { VStack, Grid } from '../../../../../shared/components/layout';
import { EmptyState } from '../../../../../shared/components/feedback/EmptyState';
import { computeIngredientNutrients, type RecipeIngredientFormValues } from '../../utils/recipeForm.utils';
import { getGramsValue } from '../../../../../shared/utils/amount.utils';
import { useUnitTypes, formatDisplayValue, formatInputValue } from '../../../../../features/units';
import { IngredientsSummary } from './IngredientsSummary';

interface IngredientsTableReadOnlyProps {
  ingredients: RecipeIngredientViewOutput[];
  totalKcal: number;
  totalProtein: number;
  totalFat: number;
  totalCarbs: number;
}

const caloriesFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 0,
});

const macroFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 1,
});

export const IngredientsTableReadOnly: React.FC<IngredientsTableReadOnlyProps> = ({
  ingredients,
  totalKcal,
  totalProtein,
  totalFat,
  totalCarbs,
}) => {
  const { t } = useTranslation();
  const { data: unitTypes } = useUnitTypes();

  return (
    <VStack>
      {/* Header */}
      <Grid className="grid-cols-[minmax(200px,1fr)_140px_80px_80px_80px_80px] px-4 py-2 text-sm font-medium text-muted-foreground border-b">
        <div>{t('recipes.templates.form.ingredients.table.headers.product')}</div>
        <div>{t('recipes.templates.form.ingredients.table.headers.quantity')}</div>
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
      </Grid>

      {/* Empty state */}
      {ingredients.length === 0 && (
        <EmptyState
          variant="bordered"
          title={t('recipes.templates.detail.view.ingredientsEmpty')}
        />
      )}

      {/* Rows */}
      {ingredients.map((ingredient, index) => {
        const product = ingredient.product ?? null;
        const grams = getGramsValue(ingredient.amount) ?? 0;

        // Convert to FormValues format for nutrient calculation
        const ingredientFormValue: RecipeIngredientFormValues = {
          productId: ingredient.product.id,
          productName: product?.name ?? ingredient.product.id,
          quantity: String(ingredient.amount.quantity),
          unitTypeId: ingredient.amount.unit.unitTypeId ?? null,
          gramsPerUnit: String(ingredient.amount.unit.gramsPerUnit),
        };

        const nutrients = computeIngredientNutrients(ingredientFormValue, product);
        const gramsLabel = formatDisplayValue(grams);

        const unitTypeId = ingredient.amount.unit.unitTypeId;
        const unitType = unitTypeId ? unitTypes?.find(t => t.id === unitTypeId) : null;
        const quantity = formatInputValue(ingredient.amount.quantity);

        const display = unitType 
          ? (
            <div className="flex flex-col items-start">
              <span className="font-medium whitespace-nowrap">
                {quantity} {unitType.shortName ?? unitType.name}
              </span>
              <span className="text-xs text-muted-foreground">({gramsLabel} g)</span>
            </div>
          )
          : (
            <span className="tabular-nums">{gramsLabel} g</span>
          );

        return (
          <Grid
          key={`${ingredient.product.id}-${index}`}
            className="grid-cols-[minmax(200px,1fr)_140px_80px_80px_80px_80px] px-4 py-2 items-center"
          >
            {/* Product */}
            <div className="text-sm">
              {product?.name ?? (
                <span className="text-muted-foreground">
                  {t('recipes.templates.detail.view.productMissing')}
                </span>
              )}
            </div>

            {/* Quantity */}
            <div className="text-sm">
              {display}
            </div>

            {/* Calories */}
            <div className="text-right text-sm tabular-nums">
              {nutrients ? `${caloriesFormatter.format(nutrients.kcal)} kcal` : '-'}
            </div>

            {/* Protein */}
            <div className="text-right text-sm tabular-nums">
              {nutrients ? `${macroFormatter.format(nutrients.protein)} g` : '-'}
            </div>

            {/* Fat */}
            <div className="text-right text-sm tabular-nums">
              {nutrients ? `${macroFormatter.format(nutrients.fat)} g` : '-'}
            </div>

            {/* Carbs */}
            <div className="text-right text-sm tabular-nums">
              {nutrients ? `${macroFormatter.format(nutrients.carbs)} g` : '-'}
            </div>
          </Grid>
        );
      })}

      {/* Summary */}
      {ingredients.length > 0 && (
        <IngredientsSummary
          variant="table"
          totalKcal={totalKcal}
          totalProtein={totalProtein}
          totalFat={totalFat}
          totalCarbs={totalCarbs}
          gridTemplate="grid-cols-[minmax(200px,1fr)_140px_80px_80px_80px_80px]"
          leadingPlaceholders={2}
        />
      )}
    </VStack>
  );
};
