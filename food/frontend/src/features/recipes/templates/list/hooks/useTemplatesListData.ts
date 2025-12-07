import React from "react";

import { useTemplatesInfiniteQuery } from "../../services/templates.queries";
import type { RecipeTemplateListItemViewOutput } from "../../../../../api/gen/types.gen";
import type { RecipeTemplateQuery } from "../../shared/types";

interface UseTemplatesListDataOptions {
  query: RecipeTemplateQuery;
}

export const useTemplatesListData = ({
  query: templateQuery,
}: UseTemplatesListDataOptions) => {
  const query = useTemplatesInfiniteQuery({ query: templateQuery });
  const pages = React.useMemo(() => query.data?.pages ?? [], [query.data]);

  const items = React.useMemo<RecipeTemplateListItemViewOutput[]>(() => {
    if (pages.length === 0) {
      return [];
    }

    const accumulator = new Map<string, RecipeTemplateListItemViewOutput>();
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
