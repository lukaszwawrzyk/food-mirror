import React from 'react';

import type { MealSlot, RecipeTemplateListItemViewOutput } from '../../../../../api/gen/types.gen';
import { ChipGroup, Grid, HStack, VStack } from '../../../../../shared/components/layout';
import { useDebouncedValue } from '../../../../../shared/hooks/useDebouncedValue';
import { InfiniteLoader } from '../../../../../shared/components/feedback/InfiniteLoader';
import type { TranslationKey } from '../../../../../core/i18n';
import { SearchInput } from '../../../../../shared/components/ui/search-input';
import { FilterPanel } from '../../../../../shared/components/data/FilterPanel';
import { SortControl } from '../../list/components/SortControl';
import { RecipeTemplateSlotSelect } from './RecipeTemplateSlotSelect';
import { RecipeTemplateIngredientMultiSelect } from './RecipeTemplateIngredientMultiSelect';
import type {
  RecipeTemplateIngredientOption,
  RecipeTemplateQuery,
  RecipeTemplateSort,
} from '../types';
import { Button } from '../../../../../shared/components/ui/button';
import { FilterIcon } from 'lucide-react';
import { cn } from '../../../../../shared/utils/cn.utils';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../../../../shared/components/ui/collapsible';
import { DismissableBadge } from '../../../../../shared/components/ui/DismissableBadge';

export interface RecipeTemplateListLabels {
  searchPlaceholder: string;
  searchAriaLabel: string;
  searchDescription: string;
  clearSearch: string;
  filtersToggle: string;
  filtersCount: (count: number) => string;
  slotLabel: string;
  slotPlaceholder: string;
  slotAnyLabel: string;
  slotChip: (slotName: string) => string;
  slotChipClear: string;
  ingredientsLabel: string;
  ingredientsPlaceholder: string;
  ingredientsSearchPlaceholder: string;
  ingredientsEmpty: string;
  ingredientsNoMatch: string;
  ingredientsClear: string;
  ingredientChipClear: string;
  sortLabel: string;
  sortNameAsc: string;
  sortLastEatenAsc: string;
}

interface RecipeTemplateListProps {
  items: RecipeTemplateListItemViewOutput[];
  query: RecipeTemplateQuery;
  onQueryChange: (query: RecipeTemplateQuery) => void;
  renderItem: (item: RecipeTemplateListItemViewOutput, index: number) => React.ReactNode;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onLoadMore?: () => void;
  loadingKey: TranslationKey;
  loadMoreKey: TranslationKey;
  labels: RecipeTemplateListLabels;
  mealSlots: MealSlot[];
  ingredientOptions: RecipeTemplateIngredientOption[];
  isLoading?: boolean;
  compact?: boolean;
}

export const RecipeTemplateList: React.FC<RecipeTemplateListProps> = ({
  items,
  query,
  onQueryChange,
  renderItem,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  loadingKey,
  loadMoreKey,
  labels,
  mealSlots,
  ingredientOptions,
  isLoading = false,
  compact = false,
}) => {
  const [searchInput, setSearchInput] = React.useState(query.text ?? '');
  const [isFiltersExpanded, setIsFiltersExpanded] = React.useState(false);
  const debouncedSearch = useDebouncedValue(searchInput, { delay: 350 });

  React.useEffect(() => {
    setSearchInput(query.text ?? '');
  }, [query.text]);

  React.useEffect(() => {
    const trimmed = debouncedSearch.trim();
    const sanitized = trimmed.length > 0 ? trimmed.slice(0, 200) : null;
    const current = query.text?.trim() ?? null;

    if (current === sanitized) {
      return;
    }

    onQueryChange({
      ...query,
      text: sanitized,
    });
  }, [debouncedSearch, onQueryChange, query]);

  const selectedSlotId = query.slotIds && query.slotIds.length > 0 ? query.slotIds[0] : null;
  const slotLabel = React.useMemo(() => {
    if (!selectedSlotId) {
      return null;
    }
    const match = mealSlots.find((slot) => slot.id === selectedSlotId);
    return match?.name ?? selectedSlotId;
  }, [mealSlots, selectedSlotId]);

  const handleSlotChange = React.useCallback(
    (slotId: string | null) => {
      onQueryChange({
        ...query,
        slotIds: slotId ? [slotId] : [],
      });
    },
    [onQueryChange, query],
  );

  const handleIngredientChange = React.useCallback(
    (ids: string[]) => {
      onQueryChange({
        ...query,
        ingredientIds: ids,
      });
    },
    [onQueryChange, query],
  );

  const handleSortChange = React.useCallback(
    (sort: RecipeTemplateSort) => {
      onQueryChange({
        ...query,
        sort,
      });
    },
    [onQueryChange, query],
  );

  const activeIngredients = React.useMemo(() => {
    const selected = query.ingredientIds ?? [];
    if (selected.length === 0) {
      return [] as RecipeTemplateIngredientOption[];
    }
    return selected
      .map((id) => ingredientOptions.find((option) => option.id === id) ?? { id, name: id })
      .filter(Boolean);
  }, [ingredientOptions, query.ingredientIds]);

  const handleRemoveIngredient = React.useCallback(
    (id: string) => {
      const current = query.ingredientIds ?? [];
      onQueryChange({
        ...query,
        ingredientIds: current.filter((item) => item !== id),
      });
    },
    [onQueryChange, query],
  );

  const activeFiltersCount = React.useMemo(() => {
    let count = 0;
    if (selectedSlotId) count += 1;
    count += (query.ingredientIds ?? []).length;
    return count;
  }, [selectedSlotId, query.ingredientIds]);

  const sortValue = query.sort ?? 'name';
  const sortOptions = React.useMemo(
    () => [
      { value: 'lastEaten' as RecipeTemplateSort, label: labels.sortLastEatenAsc },
      { value: 'name' as RecipeTemplateSort, label: labels.sortNameAsc },
    ],
    [labels.sortLastEatenAsc, labels.sortNameAsc],
  );

  return (
    <VStack gap={2}>
      <FilterPanel asChild>
        <section>
          <VStack>
            {compact ? (
              <Collapsible open={isFiltersExpanded} onOpenChange={setIsFiltersExpanded}>
                <HStack align="stretch">
                  <div className="flex-1">
                    <SearchInput
                      value={searchInput}
                      onChange={setSearchInput}
                      onClear={() => setSearchInput('')}
                      placeholder={labels.searchPlaceholder}
                      ariaLabel={labels.searchAriaLabel}
                      description={labels.searchDescription}
                      clearLabel={labels.clearSearch}
                      maxLength={200}
                    />
                  </div>
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="outline"
                      size="default"
                      className="relative h-10 w-10 shrink-0 p-0"
                      aria-label={labels.filtersToggle}
                    >
                      <FilterIcon className="h-4 w-4" aria-hidden="true" />
                      {activeFiltersCount > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
                          {activeFiltersCount}
                        </span>
                      )}
                    </Button>
                  </CollapsibleTrigger>
                </HStack>

                <CollapsibleContent>
                  <div className="pt-4">
                    <VStack>
                      <RecipeTemplateSlotSelect
                        slots={mealSlots}
                        value={selectedSlotId}
                        onChange={handleSlotChange}
                        label={labels.slotLabel}
                        placeholder={labels.slotPlaceholder}
                        anyOptionLabel={labels.slotAnyLabel}
                      />
                      <RecipeTemplateIngredientMultiSelect
                        options={ingredientOptions}
                        selectedIds={query.ingredientIds ?? []}
                        onChange={handleIngredientChange}
                        label={labels.ingredientsLabel}
                        placeholder={labels.ingredientsPlaceholder}
                        searchPlaceholder={labels.ingredientsSearchPlaceholder}
                        emptyLabel={labels.ingredientsEmpty}
                        noMatchLabel={labels.ingredientsNoMatch}
                        clearLabel={labels.ingredientsClear}
                        disabled={ingredientOptions.length === 0 && (query.ingredientIds?.length ?? 0) === 0}
                      />
                      <SortControl
                        label={labels.sortLabel}
                        value={sortValue}
                        options={sortOptions}
                        onChange={(value) => handleSortChange(value as RecipeTemplateSort)}
                      />
                    </VStack>
                  </div>
                </CollapsibleContent>
            </Collapsible>
          ) : (
            <>
              <SearchInput
                value={searchInput}
                onChange={setSearchInput}
                onClear={() => setSearchInput('')}
                placeholder={labels.searchPlaceholder}
                ariaLabel={labels.searchAriaLabel}
                description={labels.searchDescription}
                clearLabel={labels.clearSearch}
                maxLength={200}
              />
              <Grid cols={1} className="md:grid-cols-3">
                <RecipeTemplateSlotSelect
                  slots={mealSlots}
                  value={selectedSlotId}
                  onChange={handleSlotChange}
                  label={labels.slotLabel}
                  placeholder={labels.slotPlaceholder}
                  anyOptionLabel={labels.slotAnyLabel}
                />
                <RecipeTemplateIngredientMultiSelect
                  options={ingredientOptions}
                  selectedIds={query.ingredientIds ?? []}
                  onChange={handleIngredientChange}
                  label={labels.ingredientsLabel}
                  placeholder={labels.ingredientsPlaceholder}
                  searchPlaceholder={labels.ingredientsSearchPlaceholder}
                  emptyLabel={labels.ingredientsEmpty}
                  noMatchLabel={labels.ingredientsNoMatch}
                  clearLabel={labels.ingredientsClear}
                  disabled={ingredientOptions.length === 0 && (query.ingredientIds?.length ?? 0) === 0}
                />
                <SortControl
                  label={labels.sortLabel}
                  value={sortValue}
                  options={sortOptions}
                  onChange={(value) => handleSortChange(value as RecipeTemplateSort)}
                />
              </Grid>
            </>
          )}

          {(selectedSlotId || activeIngredients.length > 0) && (
            <ChipGroup>
              {selectedSlotId && slotLabel ? (
                <DismissableBadge
                  variant="secondary"
                  onDismiss={() => handleSlotChange(null)}
                  dismissLabel={labels.slotChipClear}
                >
                  {labels.slotChip(slotLabel)}
                </DismissableBadge>
              ) : null}
              {activeIngredients.map((ingredient) => (
                <DismissableBadge
                  key={ingredient.id}
                  variant="secondary"
                  onDismiss={() => handleRemoveIngredient(ingredient.id)}
                  dismissLabel={`${labels.ingredientChipClear} ${ingredient.name}`}
                >
                  {ingredient.name}
                </DismissableBadge>
              ))}
            </ChipGroup>
          )}
          </VStack>
        </section>
      </FilterPanel>

      <VStack gap={2} className={cn({ 'opacity-50': isLoading })} role="list">
        {items.map((item, index) => (
          <React.Fragment key={item.templateId}>{renderItem(item, index)}</React.Fragment>
        ))}
        {onLoadMore && (
          <InfiniteLoader
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            onLoadMore={onLoadMore}
            loadingKey={loadingKey}
            loadMoreKey={loadMoreKey}
          />
        )}
      </VStack>
    </VStack>
  );
};
