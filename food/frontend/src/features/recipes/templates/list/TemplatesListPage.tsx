import React from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import { Page } from '../../../../shared/components/layout/Page';
import { useTranslation } from '../../../../core/i18n';
import { useMobileLayout } from '../../../../shared/hooks/useMobileLayout';
import { TemplatesListHeader } from './components/TemplatesListHeader';
import { RefetchSpinner } from '../../../../shared/components/feedback/RefetchSpinner';
import { TemplatesListSkeleton } from './components/TemplatesListSkeleton';
import { TemplatesListEmptyState } from './components/TemplatesListEmptyState';
import { TemplatesListErrorState } from './components/TemplatesListErrorState';
import { useTemplatesListData } from './hooks/useTemplatesListData';
import { useMealSlotsQuery } from '../services/templates.queries';
import { RecipeTemplateList } from '../shared/components/RecipeTemplateList';
import { ManageTemplateRenderer } from './components/ManageTemplateRenderer';
import { useRecipeTemplateIngredientOptions } from '../shared/hooks/useRecipeTemplateIngredientOptions';
import type { RecipeTemplateListItemViewOutput } from '../../../../api/gen/types.gen';
import type { RecipeTemplateQuery } from '../shared/types';
import {
  DEFAULT_TEMPLATES_SEARCH_STATE,
  mergeTemplatesSearch,
  parseTemplatesSearch,
  type TemplatesListSearchState,
} from './utils/searchParams';

export const TemplatesListPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isMobileLayout = useMobileLayout();
  const search = useSearch({ from: '/recipes/templates/' }) as TemplatesListSearchState;

  const updateSearch = React.useCallback(
    (updates: Partial<TemplatesListSearchState>) => {
      void navigate({
        to: '/recipes/templates',
        search: (current) =>
          mergeTemplatesSearch(
            parseTemplatesSearch((current as Record<string, unknown>) ?? DEFAULT_TEMPLATES_SEARCH_STATE),
            updates,
          ),
        replace: true,
      });
    },
    [navigate],
  );

  const templateQuery = React.useMemo<RecipeTemplateQuery>(() => {
    return {
      text: search.name ?? null,
      slotIds: search.allowed_slot_id ? [search.allowed_slot_id] : [],
      ingredientIds: search.ingredient_ids ?? [],
      sort: 'name',
    };
  }, [search.allowed_slot_id, search.ingredient_ids, search.name]);

  const templatesQuery = useTemplatesListData({ query: templateQuery });
  const mealSlotsQuery = useMealSlotsQuery();
  const ingredientOptionsQuery = useRecipeTemplateIngredientOptions();



  const handleQueryChange = React.useCallback(
    (nextQuery: RecipeTemplateQuery) => {
      updateSearch({
        name: nextQuery.text ?? null,
        allowed_slot_id: nextQuery.slotIds && nextQuery.slotIds.length > 0 ? nextQuery.slotIds[0] : null,
        ingredient_ids: nextQuery.ingredientIds ?? [],
      });
    },
    [updateSearch],
  );


  const isSpinnerVisible = templatesQuery.isFetching && !templatesQuery.isPending;

  const handleCreateTemplate = React.useCallback(() => {
    void navigate({ to: '/recipes/templates/new' });
  }, [navigate]);

  const handleRetry = React.useCallback(() => {
    void templatesQuery.refetch();
  }, [templatesQuery]);

  const listLabels = React.useMemo(
    () => ({
      searchPlaceholder: t('recipes.templates.list.controls.searchPlaceholder'),
      searchAriaLabel: t('recipes.templates.list.controls.searchAriaLabel'),
      searchDescription: t('recipes.templates.list.controls.searchDescription'),
      clearSearch: t('recipes.templates.list.controls.clearSearch'),
      filtersToggle: t('recipes.templates.list.filters.filtersToggle'),
      filtersCount: (count: number) => t('recipes.templates.list.filters.filtersCount', { count }),
      slotLabel: t('recipes.templates.list.filters.slotLabel'),
      slotPlaceholder: t('recipes.templates.list.filters.slotPlaceholder'),
      slotAnyLabel: t('recipes.templates.list.filters.slotAny'),
      slotChip: (slot: string) => t('recipes.templates.list.controls.allowedSlot', { slot }),
      slotChipClear: t('recipes.templates.list.controls.clearSlot'),
      ingredientsLabel: t('recipes.templates.list.filters.ingredientsLabel'),
      ingredientsPlaceholder: t('recipes.templates.list.filters.ingredientsPlaceholder'),
      ingredientsSearchPlaceholder: t('recipes.templates.list.filters.ingredientsSearchPlaceholder'),
      ingredientsEmpty: t('recipes.templates.list.filters.ingredientsEmpty'),
      ingredientsNoMatch: t('recipes.templates.list.filters.ingredientsNoMatch'),
      ingredientsClear: t('recipes.templates.list.filters.ingredientsClear'),
      ingredientChipClear: t('recipes.templates.list.filters.ingredientsClear'),
      sortLabel: t('recipes.templates.list.controls.sortLabel'),
      sortNameAsc: t('recipes.templates.list.controls.sortNameAsc'),
      sortLastEatenAsc: t('recipes.templates.list.controls.sortLastEatenAsc'),
    }),
    [t],
  );

  const itemRefs = React.useRef<(HTMLDivElement | null)[]>([]);

  const focusItem = React.useCallback((index: number) => {
    const node = itemRefs.current[index];
    if (node) {
      node.focus();
    }
  }, []);

  const handleKeyDown = React.useCallback(
    (index: number) =>
      (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
          event.preventDefault();
          const nextIndex = Math.min(templatesQuery.items.length - 1, index + 1);
          focusItem(nextIndex);
          return;
        }

        if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
          event.preventDefault();
          const prevIndex = Math.max(0, index - 1);
          focusItem(prevIndex);
          return;
        }

        if (event.key === 'Home') {
          event.preventDefault();
          focusItem(0);
          return;
        }

        if (event.key === 'End') {
          event.preventDefault();
          focusItem(templatesQuery.items.length - 1);
          return;
        }

        if (event.key === 'Enter') {
          event.preventDefault();
          const link = itemRefs.current[index]?.querySelector<HTMLAnchorElement>('a[href]');
          link?.click();
          return;
        }
      },
    [focusItem, templatesQuery.items.length],
  );

  const renderManageItem = React.useCallback(
    (item: RecipeTemplateListItemViewOutput, index: number) => (
      <ManageTemplateRenderer
        ref={(node) => {
          itemRefs.current[index] = node;
        }}
        template={item}
        detailLabel={t('recipes.templates.list.card.nutrientsLabel')}
        onKeyDown={handleKeyDown(index)}
      />
    ),
    [handleKeyDown, t],
  );

  const ingredientOptions = ingredientOptionsQuery.data ?? [];
  const shouldRenderList = !templatesQuery.isPending || templatesQuery.items.length > 0;

  return (
    <Page>
      <TemplatesListHeader
        title={t('recipes.templates.list.header.title')}
        description={t('recipes.templates.list.header.description')}
        createLabel={t('recipes.templates.list.header.create')}
        onCreate={handleCreateTemplate}
      />

      {shouldRenderList ? (
        <div className="relative">
          <RecipeTemplateList
            items={templatesQuery.items}
            query={templateQuery}
            onQueryChange={handleQueryChange}
            renderItem={renderManageItem}
            hasNextPage={templatesQuery.hasNextPage}
            isFetchingNextPage={templatesQuery.isFetchingNextPage}
            onLoadMore={() => {
              void templatesQuery.fetchNextPage();
            }}
            loadingKey="recipes.templates.list.loader.loading"
            loadMoreKey="recipes.templates.list.loader.loadMore"
            labels={listLabels}
            mealSlots={mealSlotsQuery.data ?? []}
            ingredientOptions={ingredientOptions}
            isLoading={templatesQuery.isPending}
            compact={isMobileLayout}
          />
          <RefetchSpinner
            isVisible={isSpinnerVisible}
            label={t('recipes.templates.list.controls.refetching')}
          />
        </div>
      ) : null}

      {templatesQuery.isPending ? (
        <TemplatesListSkeleton />
      ) : templatesQuery.isError ? (
        <TemplatesListErrorState
          title={t('recipes.templates.list.error.title')}
          description={t('recipes.templates.list.error.description')}
          retryLabel={t('recipes.templates.list.error.retry')}
          onRetry={handleRetry}
        />
      ) : templatesQuery.items.length === 0 ? (
        <TemplatesListEmptyState
          title={t('recipes.templates.list.empty.title')}
          description={t('recipes.templates.list.empty.description')}
          actionLabel={t('recipes.templates.list.empty.action')}
          onAction={handleCreateTemplate}
        />
      ) : null}

    </Page>
  );
};
