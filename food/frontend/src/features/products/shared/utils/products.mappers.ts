import type { PaginatedProduct } from '../../../../api/gen/types.gen';
import type { ProductListItem } from '../types/ProductListItem';

export const mapPaginatedProductsToListItems = (
  productsData: { pages: PaginatedProduct[] } | undefined,
  categoryNameMap: Map<string, string>,
): ProductListItem[] => {
  if (!productsData) {
    return [];
  }

  const pages = productsData.pages ?? [];
  return pages.flatMap((page) =>
    page.items.map((item) => ({
      ...item,
      categoryName: item.categoryId ? categoryNameMap.get(item.categoryId) ?? null : null,
    })),
  );
};
