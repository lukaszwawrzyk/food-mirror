import React from 'react';

import type { RecipeIngredientViewOutput } from '../../../../../api/gen/types.gen';
import { useTranslation } from '../../../../../core/i18n';
import { VStack } from '../../../../../shared/components/layout';
import { Card } from '../../../../../shared/components/ui/card';
import { EmptyState } from '../../../../../shared/components/feedback/EmptyState';
import { computeIngredientNutrients, type RecipeIngredientFormValues } from '../../utils/recipeForm.utils';
import { getGramsValue } from '../../../../../shared/utils/amount.utils';
import { useUnitTypes, formatDisplayValue } from '../../../../../features/units';
import { IngredientsSummary } from './IngredientsSummary';

interface IngredientsListReadOnlyProps {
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

export const IngredientsListReadOnly: React.FC<IngredientsListReadOnlyProps> = ({
  ingredients,
  totalKcal,
  totalProtein,
  totalFat,
  totalCarbs,
}) => {
  const { t } = useTranslation();
  const { data: unitTypes } = useUnitTypes();

  return (
    <VStack gap={2}>
      {/* Empty state */}
      {ingredients.length === 0 && (
        <EmptyState
          variant="bordered"
          title={t('recipes.templates.detail.view.ingredientsEmpty')}
        />
      )}

      {/* Ingredient cards */}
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
        const quantity = ingredient.amount.quantity;

        return (
          <Card key={`${ingredient.product.id}-${index}`} padding="comfortable">
            <VStack gap={2}>
              {/* Product name */}
              <div className="font-medium">
                {product?.name ?? (
                  <span className="text-muted-foreground">
                    {t('recipes.templates.detail.view.productMissing')}
                  </span>
                )}
              </div>

              {/* Quantity/Grams */}
              <div className="text-sm text-muted-foreground tabular-nums">
                {unitType ? (
                  <span className="flex items-baseline gap-1">
                    <span>{quantity} {unitType.shortName ?? unitType.name}</span>
                    <span className="text-xs opacity-70">({gramsLabel} g)</span>
                  </span>
                ) : (
                  <span>{gramsLabel} g</span>
                )}
              </div>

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
      {ingredients.length > 0 && (
        <Card padding="comfortable" className="bg-muted/30">
          <IngredientsSummary
            variant="card"
            totalKcal={totalKcal}
            totalProtein={totalProtein}
            totalFat={totalFat}
            totalCarbs={totalCarbs}
            className="bg-transparent p-0"
          />
        </Card>
      )}
    </VStack>
  );
};
