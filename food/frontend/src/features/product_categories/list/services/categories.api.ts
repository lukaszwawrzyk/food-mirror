import {
  createCategoryApiProductsCategoriesPost,
  deleteCategoryApiProductsCategoriesCategoryIdDelete,
  getCategoryApiProductsCategoriesCategoryIdGet,
  listCategoriesApiProductsCategoriesGet,
  updateCategoryApiProductsCategoriesCategoryIdPatch,
} from '../../../../api/gen/sdk.gen';
import type {
  CreateProductCategoryRequest,
  PaginatedProductCategoryView,
  ProductCategoryView,
  UpdateProductCategoryRequest,
} from '../../../../api/gen/types.gen';

export interface ListCategoriesParams {
  page: number;
  pageSize: number;
  query?: string | null;
  withCounts?: boolean;
}

export const listCategories = async (
  params: ListCategoriesParams,
): Promise<PaginatedProductCategoryView> => {
  const result = await listCategoriesApiProductsCategoriesGet({
    query: {
      page: params.page,
      page_size: params.pageSize,
      query: params.query ?? undefined,
      with_counts: params.withCounts ?? true,
    },
    throwOnError: true,
  });

  return result.data;
};

export const getCategory = async (
  id: string,
  options?: { withCounts?: boolean },
): Promise<ProductCategoryView> => {
  const result = await getCategoryApiProductsCategoriesCategoryIdGet({
    path: { category_id: id },
    query: {
      with_counts: options?.withCounts ?? true,
    },
    throwOnError: true,
  });

  return result.data;
};

export const createCategory = async (
  body: CreateProductCategoryRequest,
): Promise<ProductCategoryView> => {
  const result = await createCategoryApiProductsCategoriesPost({
    body,
    throwOnError: true,
  });

  return result.data;
};

export const updateCategory = async (
  id: string,
  body: UpdateProductCategoryRequest,
): Promise<ProductCategoryView> => {
  const result = await updateCategoryApiProductsCategoriesCategoryIdPatch({
    path: { category_id: id },
    body,
    throwOnError: true,
  });

  return result.data;
};

export const deleteCategory = async (id: string): Promise<void> => {
  await deleteCategoryApiProductsCategoriesCategoryIdDelete({
    path: { category_id: id },
    throwOnError: true,
  });
};
