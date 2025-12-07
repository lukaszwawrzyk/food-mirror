import React from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { ProductFormValues } from '../../form/utils/productForm.utils';
import type { ProductCategoryView } from '../../../../api/gen/types.gen';
import { computeNutritionWarnings } from '../../form/utils/productForm.utils';

export interface UseProductDetailsStateReturn {
  // Dialog states
  isCreateCategoryOpen: boolean;
  setCreateCategoryOpen: (open: boolean) => void;
  duplicateConflict: any | null;
  setDuplicateConflict: (conflict: any | null) => void;
  isDeleteDialogOpen: boolean;
  setDeleteDialogOpen: (open: boolean) => void;
  isRestrictDialogOpen: boolean;
  setRestrictDialogOpen: (open: boolean) => void;

  // Created category state
  createdCategory: ProductCategoryView | null;
  setCreatedCategory: (category: ProductCategoryView | null) => void;

  // Computed values
  nutritionWarnings: ReturnType<typeof computeNutritionWarnings>;
}

/**
 * Consolidates all state management for ProductDetailsPage
 */
export const useProductDetailsState = (
  form: UseFormReturn<ProductFormValues>,
): UseProductDetailsStateReturn => {
  // Dialog states
  const [isCreateCategoryOpen, setCreateCategoryOpen] = React.useState(false);
  const [duplicateConflict, setDuplicateConflict] = React.useState<any>(null);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [isRestrictDialogOpen, setRestrictDialogOpen] = React.useState(false);

  // Created category state
  const [createdCategory, setCreatedCategory] = React.useState<ProductCategoryView | null>(null);

  // Watch form values for nutrition warnings
  const kcal = form.watch('kcal');
  const protein = form.watch('protein');
  const fat = form.watch('fat');
  const carbs = form.watch('carbs');

  const nutritionWarnings = React.useMemo(
    () =>
      computeNutritionWarnings({
        kcal: kcal ?? '',
        protein: protein ?? '',
        fat: fat ?? '',
        carbs: carbs ?? '',
      }),
    [carbs, fat, kcal, protein],
  );

  // Auto-fill category when created
  React.useEffect(() => {
    if (!createdCategory) {
      return;
    }

    form.setValue('categoryId', createdCategory.id, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [createdCategory, form]);

  return {
    isCreateCategoryOpen,
    setCreateCategoryOpen,
    duplicateConflict,
    setDuplicateConflict,
    isDeleteDialogOpen,
    setDeleteDialogOpen,
    isRestrictDialogOpen,
    setRestrictDialogOpen,
    createdCategory,
    setCreatedCategory,
    nutritionWarnings,
  };
};
