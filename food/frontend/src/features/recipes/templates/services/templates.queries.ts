import {
  keepPreviousData,
  type InfiniteData,
  useInfiniteQuery,
} from '@tanstack/react-query';

import type {
  RecipeTemplateListItemViewOutput,
} from '../../../../api/gen/types.gen';
import { useMealSlotsQuery, useUsersQuery } from '../../shared/services/referenceData.queries';
import { searchRecipeTemplates, type SearchRecipeTemplatesParams } from './templates.api';
import type {
  RecipeTemplateQuery,
  TemplateListItemVM,
} from '../shared/types';

const DEFAULT_PAGE_SIZE = 20;

interface UseTemplatesInfiniteOptions {
  query: RecipeTemplateQuery;
  pageSize?: number;
}

interface UseTemplatesInfiniteGenericOptions<TItem> {
  query: RecipeTemplateQuery;
  pageSize?: number;
  searchFn: (params: SearchRecipeTemplatesParams) => Promise<{ items: TItem[]; pagination: { page: number; pageSize: number; total: number } }>;
  queryKeyBase: string;
}

type GenericTemplatesQueryKey<T extends string> = [
  T,
  {
    text?: string | null;
    slotId?: string | null;
    ingredientIds: string[];
    sort: string;
  },
];

const createTemplatesQueryKey = <T extends string>(base: T, query: RecipeTemplateQuery): GenericTemplatesQueryKey<T> => [
  base,
  {
    text: query.text ?? null,
    slotId: query.slotIds?.[0] ?? null,
    ingredientIds: (query.ingredientIds ?? []).slice().sort(),
    sort: `${query.sort ?? 'name'}:asc`,
  },
];

export const useTemplatesInfiniteQueryGeneric = <TItem,>({
  query,
  pageSize = DEFAULT_PAGE_SIZE,
  searchFn,
  queryKeyBase,
}: UseTemplatesInfiniteGenericOptions<TItem>) =>
  useInfiniteQuery<
    { items: TItem[]; pagination: { page: number; pageSize: number; total: number } },
    Error,
    InfiniteData<{ items: TItem[]; pagination: { page: number; pageSize: number; total: number } }, number>,
    GenericTemplatesQueryKey<string>,
    number
  >({
    queryKey: createTemplatesQueryKey(queryKeyBase, query),
    queryFn: ({ pageParam }) =>
      searchFn({
        page: typeof pageParam === 'number' ? pageParam : 1,
        pageSize,
        text: query.text,
        slotIds: query.slotIds,
        ingredientProductIds: query.ingredientIds,
        sort: query.sort,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { page, pageSize: responsePageSize, total } = lastPage.pagination;
      const loaded = page * responsePageSize;
      return loaded < total ? page + 1 : undefined;
    },
    staleTime: 10_000,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });

export const useTemplatesInfiniteQuery = ({
  query,
  pageSize = DEFAULT_PAGE_SIZE,
}: UseTemplatesInfiniteOptions) =>
  useTemplatesInfiniteQueryGeneric({
    query,
    pageSize,
    searchFn: searchRecipeTemplates,
    queryKeyBase: 'templates',
  });

export { useMealSlotsQuery, useUsersQuery };

export const mapTemplateToViewModel = (
  template: RecipeTemplateListItemViewOutput,
): TemplateListItemVM => {
  const parseMacro = (value: number | string) => {
    if (typeof value === 'number') {
      return value;
    }
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const trimmedNotes = template.notes?.trim();
  const excerptLength = 120;
  const notesExcerpt =
    trimmedNotes && trimmedNotes.length > 0
      ? trimmedNotes.length > excerptLength
        ? `${trimmedNotes.slice(0, excerptLength)}…`
        : trimmedNotes
      : undefined;

  return {
    id: template.templateId,
    name: template.name,
    notesExcerpt,
    averageCookDurationSec: template.averageCookDurationSec,
    nutrients: {
      kcal: template.nutrientsPerPortion.kcal,
      protein: parseMacro(template.nutrientsPerPortion.protein),
      fat: parseMacro(template.nutrientsPerPortion.fat),
      carbs: parseMacro(template.nutrientsPerPortion.carbs),
    },
    thumbnail: template.thumbnail ?? null,
    cookidooName: template.cookidooName,
    overnightCook: template.overnightCook ?? false,
  };
};
