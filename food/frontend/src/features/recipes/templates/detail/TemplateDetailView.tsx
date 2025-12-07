import React from 'react';
import { useNavigate } from '@tanstack/react-router';
import { AlertCircleIcon, PencilIcon, ClockIcon, LeafIcon } from 'lucide-react';

import type { ProductOutput } from '../../../../api/gen/types.gen';
import { useTranslation } from '../../../../core/i18n';
import { CookidooBadge } from '../../../../shared/components/CookidooBadge';
import { ChipGroup, HStack, Page, PageHeader, VStack } from '../../../../shared/components/layout';
import { Alert, AlertDescription, AlertTitle } from '../../../../shared/components/ui/alert';
import { Badge } from '../../../../shared/components/ui/badge';
import { Button } from '../../../../shared/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../../shared/components/ui/card';
import { Skeleton } from '../../../../shared/components/ui/skeleton';
import { ApiError } from '../../../../shared/errors/ApiError';
import { DEFAULT_TEMPLATES_SEARCH_STATE } from '../list/utils/searchParams';
import { useMealSlotsQuery } from '../services/templates.queries';
import { useRecipeTemplateQuery } from '../services/templateDetail.queries';
import {
  computeRecipeNutrients,
  type RecipeIngredientFormValues,
} from '../../shared/utils/recipeForm.utils';
import { IngredientsSectionReadOnly } from '../../shared/components/ingredients/IngredientsSectionReadOnly';
import {
  AverageCookDurationBadge,
  formatAverageCookDuration,
} from '../shared/components/AverageCookDurationBadge';

interface TemplateDetailViewProps {
  templateId: string;
  onEdit: () => void;
}

const TemplateDetailSkeleton: React.FC = () => (
  <Page>
    <header className="pt-4">
      <VStack gap={2}>
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </VStack>
    </header>
    <VStack>
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-32 w-full" />
    </VStack>
  </Page>
);

export const TemplateDetailView: React.FC<TemplateDetailViewProps> = ({ templateId, onEdit }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const templateQuery = useRecipeTemplateQuery(templateId);
  const mealSlotsQuery = useMealSlotsQuery();

  const template = templateQuery.data ?? null;
  const averageCookDurationLabel = React.useMemo(
    () => formatAverageCookDuration(template?.averageCookDurationSec ?? null),
    [template?.averageCookDurationSec],
  );

  const productsMap = React.useMemo<Map<string, ProductOutput>>(() => {
    if (!template) {
      return new Map();
    }
    return new Map(template.ingredients.map((ingredient) => [ingredient.product.id, ingredient.product] as const));
  }, [template]);

  const handleBackToList = React.useCallback(() => {
    void navigate({
      to: '/recipes/templates',
      search: () => ({ ...DEFAULT_TEMPLATES_SEARCH_STATE }),
    });
  }, [navigate]);

  const allowedSlotsContent = React.useMemo(() => {
    if (!template) {
      return null;
    }

    if (template.allowedSlotIds.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">
          {t('recipes.templates.detail.view.allowedSlotsAll')}
        </p>
      );
    }

    if (mealSlotsQuery.isLoading) {
      return (
        <p className="text-sm text-muted-foreground">
          {t('recipes.templates.detail.view.allowedSlotsLoading')}
        </p>
      );
    }

    const slots = mealSlotsQuery.data ?? [];
    const slotMap = new Map(slots.map((slot) => [slot.id, slot.name] as const));

    const badges = template.allowedSlotIds.map((slotId) => (
      <Badge key={slotId} variant="secondary">
        {slotMap.get(slotId) ?? t('recipes.templates.detail.view.allowedSlotsFallback', { slot: slotId })}
      </Badge>
    ));

    if (mealSlotsQuery.isError) {
      return (
        <VStack gap={2}>
          <ChipGroup>{badges}</ChipGroup>
          <p className="text-xs text-muted-foreground">
            {t('recipes.templates.detail.view.allowedSlotsError')}
          </p>
        </VStack>
      );
    }

    return <ChipGroup>{badges}</ChipGroup>;
  }, [mealSlotsQuery.data, mealSlotsQuery.isError, mealSlotsQuery.isLoading, t, template]);

  const tagsContent = React.useMemo(() => {
    if (!template) {
      return null;
    }

    const tags: React.ReactNode[] = [];

    if (averageCookDurationLabel) {
      tags.push(
        <AverageCookDurationBadge
          key="average-duration"
          durationSeconds={template.averageCookDurationSec}
        />,
      );
    }

    if (template.eatFreshOnly) {
      tags.push(
        <Badge key="eatFresh" variant="outline" className="gap-1">
          <LeafIcon className="h-3 w-3" />
          {t('recipes.templates.form.eatFreshOnlyLabel')}
        </Badge>
      );
    }

    if (template.overnightCook) {
      tags.push(
        <Badge key="overnight" variant="outline" className="gap-1">
          <ClockIcon className="h-3 w-3" />
          {t('recipes.templates.form.overnightCookLabel')}
        </Badge>
      );
    }

    if (tags.length === 0) {
      return null;
    }

    return <HStack gap={2} wrap>{tags}</HStack>;
  }, [averageCookDurationLabel, t, template]);

  const trimmedNotes = template?.notes?.trim() ?? '';

  const ingredientValuesForSummary = React.useMemo<RecipeIngredientFormValues[]>(() => {
    if (!template) {
      return [];
    }

    return template.ingredients.map((ingredient) => ({
      productId: ingredient.product.id,
      productName: ingredient.product.name,
      quantity: String(ingredient.amount.quantity),
      unitTypeId: ingredient.amount.unit.unitTypeId ?? null,
      gramsPerUnit: String(ingredient.amount.unit.gramsPerUnit ?? '1'),
    }));
  }, [template]);

  const nutrientSummary = React.useMemo(
    () => computeRecipeNutrients(ingredientValuesForSummary, productsMap),
    [ingredientValuesForSummary, productsMap],
  );

  if (templateQuery.isLoading) {
    return <TemplateDetailSkeleton />;
  }

  if (templateQuery.isError) {
    if (templateQuery.error instanceof ApiError && templateQuery.error.status === 404) {
      return (
        <Page>
          <Card>
            <CardHeader>
              <CardTitle>{t('recipes.templates.detail.notFound.title')}</CardTitle>
              <CardDescription>{t('recipes.templates.detail.notFound.description')}</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <Button type="button" onClick={handleBackToList}>
                {t('recipes.templates.detail.notFound.back')}
              </Button>
            </CardContent>
          </Card>
        </Page>
      );
    }

    return (
      <Page>
        <Alert variant="destructive">
          <AlertCircleIcon className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>{t('recipes.templates.detail.error.title')}</AlertTitle>
          <AlertDescription>
            <HStack gap={4} align="center" justify="between" className="flex-col sm:flex-row">
              <span>{t('recipes.templates.detail.error.description')}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void templateQuery.refetch();
                }}
              >
                {t('recipes.templates.detail.error.retry')}
              </Button>
            </HStack>
          </AlertDescription>
        </Alert>
      </Page>
    );
  }

  if (!template) {
    return null;
  }

  const actions = [
    {
      label: t('recipes.templates.detail.view.edit'),
      onClick: onEdit,
      variant: 'default' as const,
      icon: <PencilIcon className="h-4 w-4" />,
    },
  ];

  const buildImageSrc = (image?: { base64?: string | null; mimeType?: string | null } | null) =>
    image?.base64 && image?.mimeType ? `data:${image.mimeType};base64,${image.base64}` : null;

  const fullImageUrl = buildImageSrc(template.full ?? null);

  return (
    <Page>
      <PageHeader
        title={template.name}
        description={t('recipes.templates.detail.description')}
        onBackClick={handleBackToList}
        actions={actions}
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col md:flex-row-reverse">
          {/* Image section - on top for mobile, on right for desktop */}
          {fullImageUrl && (
            <div className="relative h-48 w-full md:h-auto md:w-1/3 md:min-h-[280px]">
              <img
                src={fullImageUrl}
                alt={template.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          )}

          {/* Content section */}
          <div className={`flex-1 p-6 ${fullImageUrl ? '' : 'w-full'}`}>
            <VStack gap={6}>
              <VStack gap={2}>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  {t('recipes.templates.detail.view.allowedSlotsTitle')}
                </h2>
                {allowedSlotsContent}
              </VStack>

              {tagsContent && (
                <VStack gap={2}>
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    {t('recipes.templates.detail.view.tagsTitle')}
                  </h2>
                  {tagsContent}
                </VStack>
              )}

              {template.cookidooName && (
                <VStack gap={2}>
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    {t('recipes.templates.detail.view.cookidooTitle')}
                  </h2>
                  <HStack gap={2} align="center">
                    <CookidooBadge label={t('recipes.templates.badges.cookidoo')} />
                    <span className="text-sm text-foreground">
                      {template.cookidooName}
                    </span>
                  </HStack>
                </VStack>
              )}

              <VStack gap={2}>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  {t('recipes.templates.detail.view.notesTitle')}
                </h2>
                {trimmedNotes && trimmedNotes.length > 0 ? (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                    {trimmedNotes}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {t('recipes.templates.detail.view.notesEmpty')}
                  </p>
                )}
              </VStack>
            </VStack>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-semibold">
            {t('recipes.templates.detail.view.ingredientsTitle')}
          </CardTitle>
          <CardDescription>
            {t('recipes.templates.detail.view.ingredientsDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <IngredientsSectionReadOnly
            ingredients={template.ingredients}
            totalKcal={nutrientSummary.kcal}
            totalProtein={nutrientSummary.protein}
            totalFat={nutrientSummary.fat}
            totalCarbs={nutrientSummary.carbs}
          />
        </CardContent>
      </Card>
    </Page>
  );
};
