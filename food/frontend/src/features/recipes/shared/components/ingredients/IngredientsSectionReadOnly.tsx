import React from 'react';

import type { RecipeIngredientViewOutput } from '../../../../../api/gen/types.gen';
import { useMobileLayout } from '../../../../../shared/hooks/useMobileLayout';
import { IngredientsTableReadOnly } from './IngredientsTableReadOnly';
import { IngredientsListReadOnly } from './IngredientsListReadOnly';

interface IngredientsSectionReadOnlyProps {
  ingredients: RecipeIngredientViewOutput[];
  totalKcal: number;
  totalProtein: number;
  totalFat: number;
  totalCarbs: number;
}

export const IngredientsSectionReadOnly: React.FC<IngredientsSectionReadOnlyProps> = (props) => {
  const isMobile = useMobileLayout();

  return isMobile ? (
    <IngredientsListReadOnly {...props} />
  ) : (
    <IngredientsTableReadOnly {...props} />
  );
};
