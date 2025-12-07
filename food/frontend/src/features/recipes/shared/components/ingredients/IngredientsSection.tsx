import React from 'react';
import type { UseFormReturn, FieldArrayWithId } from 'react-hook-form';

import type { ProductOutput } from '../../../../../api/gen/types.gen';
import { useMobileLayout } from '../../../../../shared/hooks/useMobileLayout';
import type { RecipeFormValues, RecipeNutritionSummary } from '../../utils/recipeForm.utils';
import { IngredientsTableDesktop } from './IngredientsTableDesktop';
import { IngredientsListMobile } from './IngredientsListMobile';

interface IngredientsSectionProps {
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

export const IngredientsSection: React.FC<IngredientsSectionProps> = (props) => {
  const isMobile = useMobileLayout();

  return isMobile ? (
    <IngredientsListMobile {...props} />
  ) : (
    <IngredientsTableDesktop {...props} />
  );
};
