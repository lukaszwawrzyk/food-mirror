import React from 'react';
import { useQuery } from '@tanstack/react-query';

import type {
  RecipeSourceAdHoc,
  RecipeSourceFromTemplate,
  ProductOutput,
  RecipeTemplateDetailView,
} from '../../../../api/gen/types.gen';
import { useTranslation } from '../../../../core/i18n';
import { VStack } from '../../../../shared/components/layout';
import { RecipeForm } from '../../../recipes/shared/components/RecipeForm';
import { useRecipeForm } from '../../../recipes/shared/hooks/useRecipeForm';
import {
  ensureRecipeFormValues,
  filterCompletedIngredients,
  mapRecipeTemplateToFormValues,
  isRecipeFormValuesPristine,
  toAmountInput,
  type RecipeFormValues,
} from '../../../recipes/shared/utils/recipeForm.utils';
import { useMealSlotsQuery } from '../../../recipes/shared/services/referenceData.queries';
import { useRecipeTemplateQuery } from '../../../recipes/templates/services/templateDetail.queries';
import { fetchProductsByIds } from '../../../recipes/templates/services/templateDetail.api';

interface RecipeEditorViewProps {
  mode: 'adHoc' | 'fromTemplate';
  formMode?: 'create' | 'edit';
  initialData?: Partial<RecipeFormValues>;
  templateId?: string;
  onValidationChange: (isValid: boolean) => void;
  onChange: (source: RecipeSourceAdHoc | RecipeSourceFromTemplate) => void;
  onFormDataChange?: (formData: RecipeFormValues) => void;
  showAllowedSlotsSelector?: boolean;
  /**
   * Whether to show the image uploader field.
   * Set to false when editing Recipe (vs RecipeTemplate) as Recipe doesn't support images.
   * @default true
   */
  showImage?: boolean;
  /**
   * Whether to show the Cookidoo name field.
   * Set to false when editing Recipe (vs RecipeTemplate) as Recipe doesn't support Cookidoo integration.
   * @default true
   */
  showCookidooName?: boolean;
  cardTitle?: string;
}

const ingredientsToComparisonPayload = (values: RecipeFormValues) =>
  filterCompletedIngredients(values.ingredients).map((ingredient) => ({
    productId: ingredient.productId,
    amount: toAmountInput(ingredient, values.portionCount),
  }));

const templateIngredientsToComparisonPayload = (template: RecipeTemplateDetailView) =>
  template.ingredients
    .filter((ingredient) => Boolean(ingredient.product?.id) && ingredient.amount)
    .map((ingredient) => ({
      productId: ingredient.product.id,
      amount: {
        quantity: Number(ingredient.amount.quantity),
        unit: {
          unitTypeId: ingredient.amount.unit.unitTypeId,
          gramsPerUnit: Number(ingredient.amount.unit.gramsPerUnit),
        },
      },
    }));

const mapFormValuesToAdHocSource = (values: RecipeFormValues): RecipeSourceAdHoc => ({
  recipeContent: {
    name: values.name.trim(),
    notes: values.notes.trim().length > 0 ? values.notes.trim() : null,
    ingredients: filterCompletedIngredients(values.ingredients).map((ingredient) => ({
      productId: ingredient.productId,
      amount: toAmountInput(ingredient, values.portionCount),
    })),
    allowedSlotIds: values.allowedSlotIds,
    eatFreshOnly: values.eatFreshOnly,
    overnightCook: values.overnightCook,
  },
});

const hasTemplateOverrides = (
  values: RecipeFormValues,
  template: RecipeTemplateDetailView,
): boolean => {
  if (values.name.trim() !== template.name.trim()) {
    return true;
  }

  const normalizedNotes = values.notes.trim();
  const templateNotes = (template.notes ?? '').trim();
  if (normalizedNotes !== templateNotes) {
    return true;
  }

  if (values.eatFreshOnly !== template.eatFreshOnly) {
    return true;
  }

  if (values.overnightCook !== template.overnightCook) {
    return true;
  }

  const currentIngredients = ingredientsToComparisonPayload(values);
  const templateIngredients = templateIngredientsToComparisonPayload(template);

  return JSON.stringify(currentIngredients) !== JSON.stringify(templateIngredients);
};

const mapFormValuesToTemplateSource = (
  values: RecipeFormValues,
  templateId: string,
  template: RecipeTemplateDetailView,
): RecipeSourceFromTemplate => {
  if (!hasTemplateOverrides(values, template)) {
    return { templateId };
  }

  return {
    templateId,
    recipeContentOverride: {
      name: values.name.trim(),
      notes: values.notes.trim().length > 0 ? values.notes.trim() : null,
      ingredients: filterCompletedIngredients(values.ingredients).map((ingredient) => ({
        productId: ingredient.productId,
        amount: toAmountInput(ingredient, values.portionCount),
      })),
      allowedSlotIds: [],
      eatFreshOnly: values.eatFreshOnly,
      overnightCook: values.overnightCook,
    },
  };
};

const RecipeEditorViewComponent: React.FC<RecipeEditorViewProps> = ({
  mode,
  formMode = 'create',
  initialData,
  templateId,
  onValidationChange,
  onChange,
  onFormDataChange,
  showAllowedSlotsSelector,
  showImage = true,
  showCookidooName = true,
  cardTitle,
}) => {
  const { t } = useTranslation();
  const mealSlotsQuery = useMealSlotsQuery();

  const templateQuery = useRecipeTemplateQuery(
    templateId ?? '',
    mode === 'fromTemplate' && Boolean(templateId),
  );

  const templateDataRef = React.useRef<RecipeTemplateDetailView | null>(templateQuery.data ?? null);
  React.useEffect(() => {
    templateDataRef.current = templateQuery.data ?? null;
  }, [templateQuery.data]);

  const [productsMap, setProductsMap] = React.useState<Map<string, ProductOutput>>(new Map());

  const templateProductIds = React.useMemo(() => {
    if (!templateQuery.data) {
      return new Set<string>();
    }

    return new Set(templateQuery.data.ingredients.map((ingredient) => ingredient.product.id));
  }, [templateQuery.data]);

  const prefillProductIds = React.useMemo(() => {
    const ids = new Set<string>();

    if (initialData?.ingredients) {
      initialData.ingredients.forEach((ingredient) => {
        if (ingredient.productId) {
          ids.add(ingredient.productId);
        }
      });
    }

    templateProductIds.forEach((id) => ids.delete(id));

    return Array.from(ids);
  }, [initialData?.ingredients, templateProductIds]);

  const prefillProductsQuery = useQuery({
    queryKey: ['planner-recipe-products', prefillProductIds],
    queryFn: () => fetchProductsByIds(prefillProductIds),
    enabled: prefillProductIds.length > 0,
    staleTime: 5 * 60 * 1000,
  });

  React.useEffect(() => {
    if (!templateQuery.data) {
      return;
    }

    setProductsMap((current) => {
      const next = new Map(current);
      templateQuery.data.ingredients.forEach(({ product }) => {
        next.set(product.id, product);
      });
      return next;
    });
  }, [templateQuery.data]);

  React.useEffect(() => {
    if (!prefillProductsQuery.data || prefillProductsQuery.data.length === 0) {
      return;
    }

    setProductsMap((current) => {
      const next = new Map(current);
      let updated = false;
      prefillProductsQuery.data.forEach((product) => {
        if (!next.has(product.id)) {
          next.set(product.id, product);
          updated = true;
        }
      });

      return updated ? next : current;
    });
  }, [prefillProductsQuery.data]);

  const onChangeRef = React.useRef(onChange);
  const onFormDataChangeRef = React.useRef(onFormDataChange);
  React.useEffect(() => {
    onChangeRef.current = onChange;
    onFormDataChangeRef.current = onFormDataChange;
  }, [onChange, onFormDataChange]);

  const { form } = useRecipeForm();

  const externalInitialValuesRef = React.useRef<string | null>(null);
  const hydratedTemplateIdRef = React.useRef<string | null>(null);

  const shouldShowAllowedSlots =
    showAllowedSlotsSelector !== undefined
      ? showAllowedSlotsSelector
      : mode === 'adHoc';

  const { isValid, isDirty } = form.formState;

  const effectiveIsValid = React.useMemo(() => {
    if (mode === 'fromTemplate') {
      if (!templateId) {
        return true;
      }
      if (!templateDataRef.current) {
        return true;
      }
      if (!isDirty) {
        return true;
      }
    }
    return isValid;
  }, [isDirty, isValid, mode, templateId]);

  React.useEffect(() => {
    onValidationChange(effectiveIsValid);
  }, [effectiveIsValid, onValidationChange]);

  React.useEffect(() => {
    if (!initialData) {
      return;
    }

    const sanitized = ensureRecipeFormValues(initialData);
    const serialized = JSON.stringify(sanitized);

    if (externalInitialValuesRef.current === serialized) {
      return;
    }

    form.reset(sanitized, {
      keepDirty: false,
      keepErrors: false,
    });

    externalInitialValuesRef.current = serialized;
    hydratedTemplateIdRef.current = templateId ?? hydratedTemplateIdRef.current;
  }, [form, initialData, templateId]);

  React.useEffect(() => {
    if (mode !== 'fromTemplate') {
      hydratedTemplateIdRef.current = null;
      return;
    }

    if (!templateId || !templateQuery.data) {
      return;
    }

    const sanitizedInitial = initialData ? ensureRecipeFormValues(initialData) : null;
    const initialIsPristine = sanitizedInitial
      ? isRecipeFormValuesPristine(sanitizedInitial)
      : true;

    if (!initialIsPristine) {
      hydratedTemplateIdRef.current = templateId;
      return;
    }

    if (hydratedTemplateIdRef.current === templateId) {
      return;
    }

    const values = mapRecipeTemplateToFormValues(templateQuery.data);
    const serialized = JSON.stringify(values);

    form.reset(values, {
      keepDirty: false,
      keepErrors: false,
    });

    hydratedTemplateIdRef.current = templateId;
    externalInitialValuesRef.current = serialized;
  }, [form, initialData, mode, templateId, templateQuery.data]);

  const handleProductChange = React.useCallback(
    (index: number, product: ProductOutput | null, previousId: string | null) => {
      setProductsMap((current) => {
        const next = new Map(current);
        if (previousId && (!product || product.id !== previousId)) {
          next.delete(previousId);
        }
        if (product) {
          next.set(product.id, product);
        }
        return next;
      });
    },
    [],
  );

  React.useEffect(() => {
    if (productsMap.size === 0) {
      return;
    }

    const ingredients = form.getValues('ingredients');
    ingredients.forEach((ingredient, index) => {
      const product = productsMap.get(ingredient.productId);
      if (product && ingredient.productName !== product.name) {
        form.setValue(`ingredients.${index}.productName`, product.name, {
          shouldDirty: false,
          shouldValidate: false,
        });
      }
    });
  }, [form, productsMap]);

  React.useEffect(() => {
    const emit = (values: RecipeFormValues) => {
      const serialized = JSON.stringify(values);
      onFormDataChangeRef.current?.(values);

      if (mode === 'fromTemplate' && templateId) {
        const templateData = templateDataRef.current;
        if (!templateData) {
          onChangeRef.current({ templateId });
          externalInitialValuesRef.current = serialized;
          return;
        }

        onChangeRef.current(
          mapFormValuesToTemplateSource(values, templateId, templateData),
        );
        externalInitialValuesRef.current = serialized;
        return;
      }

      onChangeRef.current(mapFormValuesToAdHocSource(values));
      externalInitialValuesRef.current = serialized;
    };

    const subscription = form.watch((values) => {
      emit(values as RecipeFormValues);
    });

    emit(form.getValues());

    return () => subscription.unsubscribe();
  }, [form, mode, templateId]);

  return (
    <VStack>
      <RecipeForm
        mode={formMode}
        form={form}
        productsMap={productsMap}
        onProductChange={handleProductChange}
        showAllowedSlots={shouldShowAllowedSlots}
        allowedSlots={mealSlotsQuery.data ?? []}
        allowedSlotsLoading={mealSlotsQuery.isLoading}
        allowedSlotsCopy={
          shouldShowAllowedSlots
            ? {
              description: t('recipes.planner.editor.allowedSlots.description'),
              helperText: t('recipes.planner.editor.allowedSlots.hint'),
            }
            : undefined
        }
        showImage={showImage}
        showCookidooName={showCookidooName}
        cardTitle={cardTitle}
      />
    </VStack>
  );
};

export const RecipeEditorView = React.memo(RecipeEditorViewComponent);
