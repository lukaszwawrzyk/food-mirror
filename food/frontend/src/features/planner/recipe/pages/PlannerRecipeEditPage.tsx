import React from 'react';
import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';

import { Page } from '../../../../shared/components/layout/Page';
import { VStack } from '../../../../shared/components/layout';
import { PageHeader, type PageHeaderAction } from '../../../../shared/components/layout/PageHeader';
import { Alert, AlertDescription, AlertTitle } from '../../../../shared/components/ui/alert';
import { Skeleton } from '../../../../shared/components/ui/skeleton';
import { useTranslation } from '../../../../core/i18n';
import { useUpdateRecipeMutation } from '../hooks/useUpdateRecipeMutation';
import { useRecipeQuery, useRecipeUsageQuery } from '../services/recipe.queries';
import type { RecipeSourceAdHoc } from '../../../../api/gen/types.gen';
import type { PlannerSearchState } from '../../shared/utils/searchParams';
import { RecipeEditorView } from '../../meal/components/RecipeEditorView';
import {
  createEmptyIngredient,
  filterCompletedIngredients,
  toAmountInput,
  type RecipeFormValues,
} from '../../../recipes/shared/utils/recipeForm.utils';
import { formatInputValue } from '../../../units';
import { shoppingLatestListQueryKey } from '../../../shopping/services/shopping.queries';

const useUsageRange = (search: PlannerSearchState): { from: string; to: string } => {
  return React.useMemo(() => {
    if (search.from_date && search.to_date) {
      return { from: search.from_date, to: search.to_date };
    }

    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const fromDateStr = start.toISOString().split('T')[0];
    const toDateStr = end.toISOString().split('T')[0];

    return { from: fromDateStr, to: toDateStr };
  }, [search.from_date, search.to_date]);
};

export const PlannerRecipeEditPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const params = useParams({ from: '/planner/recipes/$recipeId/edit' });
  const search = useSearch({ from: '/planner/recipes/$recipeId/edit' }) as PlannerSearchState;
  const range = useUsageRange(search);
  const queryClient = useQueryClient();

  const [isValid, setIsValid] = React.useState(false);
  const [recipeData, setRecipeData] = React.useState<RecipeSourceAdHoc | null>(null);

  const { data: recipeDetail, isLoading: isLoadingRecipe, isError: isRecipeError } = useRecipeQuery(
    { recipeId: params.recipeId },
    { enabled: Boolean(params.recipeId) },
  );

  const { data: usageData } = useRecipeUsageQuery(
    { recipeId: params.recipeId, fromDate: range.from, toDate: range.to },
    { enabled: Boolean(params.recipeId) },
  );

  const updateRecipeMutation = useUpdateRecipeMutation();

  const initialData = React.useMemo<RecipeFormValues | undefined>(() => {
    if (!recipeDetail) {
      return undefined;
    }

    return {
      name: recipeDetail.name,
      notes: recipeDetail.notes ?? '',
      portionCount: '1',
      ingredients:
        recipeDetail.ingredients.length > 0
          ? recipeDetail.ingredients.map((ingredient) => ({
            productId: ingredient.product.id,
            productName: ingredient.product.name,
            quantity: formatInputValue(ingredient.amount.quantity),
            unitTypeId: ingredient.amount.unit.unitTypeId ?? null,
            gramsPerUnit: formatInputValue(ingredient.amount.unit.gramsPerUnit),
          }))
          : [createEmptyIngredient()],
      allowedSlotIds: [],
      image: null,
      cookidooName: '',
      eatFreshOnly: recipeDetail.eatFreshOnly,
      overnightCook: recipeDetail.overnightCook,
    };
  }, [recipeDetail]);

  React.useEffect(() => {
    if (!initialData) {
      return;
    }

    const normalizedIngredients = filterCompletedIngredients(initialData.ingredients).map(
      (ingredient) => ({
        productId: ingredient.productId,
        amount: toAmountInput(ingredient, initialData.portionCount),
      }),
    );

    setRecipeData({
      recipeContent: {
        name: initialData.name,
        notes: initialData.notes.trim().length > 0 ? initialData.notes.trim() : null,
        ingredients: normalizedIngredients,
        allowedSlotIds: initialData.allowedSlotIds,
        eatFreshOnly: initialData.eatFreshOnly,
        overnightCook: initialData.overnightCook,
      },
    });
  }, [initialData]);

  const usageCount = usageData?.mealCount ?? 0;

  const handleNavigateBack = React.useCallback(() => {
    void navigate({
      to: '/planner',
      search: () => ({
        from_date: search.from_date ?? null,
        to_date: search.to_date ?? null,
      }),
    });
  }, [navigate, search.from_date, search.to_date]);

  const handleSave = React.useCallback(async () => {
    if (!recipeData || !isValid) {
      return;
    }

    try {
      await updateRecipeMutation.mutateAsync({
        recipeId: params.recipeId,
        payload: {
          name: recipeData.recipeContent.name,
          notes: recipeData.recipeContent.notes || null,
          ingredients: recipeData.recipeContent.ingredients.map((ingredient) => ({
            productId: ingredient.productId,
            amount: ingredient.amount,
          })),
          eatFreshOnly: recipeData.recipeContent.eatFreshOnly,
          overnightCook: recipeData.recipeContent.overnightCook,
        },
      });

      await queryClient.invalidateQueries({ queryKey: ['planner'] });
      await queryClient.invalidateQueries({ queryKey: ['recipe', params.recipeId] });
      await queryClient.invalidateQueries({ queryKey: shoppingLatestListQueryKey });

      handleNavigateBack();
    } catch (error) {
      console.error('Failed to update recipe:', error);
    }
  }, [handleNavigateBack, isValid, params.recipeId, queryClient, recipeData, updateRecipeMutation]);

  if (isLoadingRecipe) {
    const loadingActions = [
      {
        label: t('common.loading'),
        onClick: () => { },
        variant: 'default' as const,
        disabled: true,
      },
    ];

    return (
      <Page maxWidth="wide">
        <PageHeader
          title={t('recipes.planner.editModals.editIngredients.title')}
          onBackClick={handleNavigateBack}
          actions={loadingActions}
        />
        <VStack>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-40 w-full" />
        </VStack>
      </Page>
    );
  }

  if (isRecipeError || !recipeDetail) {
    const errorActions: PageHeaderAction[] = [];

    return (
      <Page maxWidth="wide" className="gap-6">
        <PageHeader
          title={t('recipes.planner.editModals.editIngredients.title')}
          onBackClick={handleNavigateBack}
          actions={errorActions}
        />
        <Alert variant="destructive">
          <AlertTitle>{t('recipes.planner.editor.errors.title')}</AlertTitle>
          <AlertDescription>{t('recipes.planner.editor.errors.generic')}</AlertDescription>
        </Alert>
      </Page>
    );
  }

  const saveDisabled = !isValid || updateRecipeMutation.isPending;
  const saveLabel = updateRecipeMutation.isPending
    ? t('common.loading')
    : t('recipes.planner.wizard.actions.save');

  const pageActions = [
    {
      label: saveLabel,
      onClick: handleSave,
      variant: 'default' as const,
      disabled: saveDisabled,
    },
  ];

  return (
    <Page>
      <PageHeader
        title={t('recipes.planner.editModals.editIngredients.title')}
        onBackClick={handleNavigateBack}
        actions={pageActions}
      />

      {usageCount > 0 ? (
        <Alert variant="info">
          <AlertDescription>
            {t('recipes.planner.editModals.editIngredients.usageBanner', { count: usageCount })}
          </AlertDescription>
        </Alert>
      ) : null}

      <RecipeEditorView
        mode="adHoc"
        formMode="edit"
        initialData={initialData}
        onValidationChange={setIsValid}
        onChange={(source) => {
          if (source && 'recipeContent' in source) {
            setRecipeData(source);
          }
        }}
        showAllowedSlotsSelector={false}
        showImage={false}
        showCookidooName={false}
      />
    </Page>
  );
};
