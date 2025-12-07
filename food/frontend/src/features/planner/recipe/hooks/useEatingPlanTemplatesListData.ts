import React from "react";

import { useEatingPlanRecipeTemplatesInfiniteQuery } from "../services/recipeTemplates.queries";
import type { EatingPlanRecipeTemplateViewOutput } from "../../../../api/gen/types.gen";
import type { RecipeTemplateQuery } from "../../../recipes/templates/shared/types";

interface UseEatingPlanTemplatesListDataOptions {
  query: RecipeTemplateQuery;
}

export const useEatingPlanTemplatesListData = ({
  query: templateQuery,
}: UseEatingPlanTemplatesListDataOptions) => {
  const query = useEatingPlanRecipeTemplatesInfiniteQuery({ query: templateQuery });
  const pages = React.useMemo(() => query.data?.pages ?? [], [query.data]);

  const items = React.useMemo<EatingPlanRecipeTemplateViewOutput[]>(() => {
    if (pages.length === 0) {
      return [];
    }

    const accumulator = new Map<string, EatingPlanRecipeTemplateViewOutput>();
    for (const page of pages) {
      for (const item of page.items) {
        accumulator.set(item.templateId, item);
      }
    }

    return Array.from(accumulator.values());
  }, [pages]);

  const total = React.useMemo(() => {
    if (pages.length === 0) {
      return 0;
    }

    return pages.reduce((currentTotal, page) => {
      const pageTotal = page.pagination.total;
      return pageTotal > currentTotal ? pageTotal : currentTotal;
    }, 0);
  }, [pages]);

  return {
    items,
    total,
    hasNextPage: query.hasNextPage,
    isError: query.isError,
    isPending: query.isPending,
    isFetching: query.isFetching,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: query.fetchNextPage,
    refetch: query.refetch,
  };
};
