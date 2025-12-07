import {
  archiveProductApiProductsProductIdArchivePost,
  deleteProductApiProductsProductIdDelete,
  getProductApiProductsProductIdGet,
  listProductsApiProductsGet,
  unarchiveProductApiProductsProductIdUnarchivePost,
  updateProductApiProductsProductIdPatch,
} from '../../../api/gen/sdk.gen';
import type {
  PaginatedProduct,
  ProductSortBy,
  ProductOutput,
  UpdateProductRequest,
  SortingOrder,
} from '../../../api/gen/types.gen';

export interface ListProductsParams {
  page: number;
  pageSize: number;
  sortBy: ProductSortBy;
  sortOrder: SortingOrder;
  query?: string | null;
  categoryIds?: string[];
  includeArchived?: boolean;
}

export const listProducts = async (
  params: ListProductsParams,
): Promise<PaginatedProduct> => {
  const result = await listProductsApiProductsGet({
    query: {
      page: params.page,
      page_size: params.pageSize,
      sort_by: params.sortBy,
      sort_order: params.sortOrder,
      query: params.query ?? undefined,
      category_id: params.categoryIds && params.categoryIds.length > 0 ? params.categoryIds : undefined,
      include_archived: params.includeArchived ?? false,
    },
    throwOnError: true,
  });

  return result.data;
};

export const getProduct = async (id: string): Promise<ProductOutput> => {
  const result = await getProductApiProductsProductIdGet({
    path: { product_id: id },
    throwOnError: true,
  });

  return result.data;
};

export const archiveProduct = async (id: string): Promise<ProductOutput> => {
  const result = await archiveProductApiProductsProductIdArchivePost({
    path: { product_id: id },
    throwOnError: true,
  });

  return result.data;
};

export const unarchiveProduct = async (id: string): Promise<ProductOutput> => {
  const result = await unarchiveProductApiProductsProductIdUnarchivePost({
    path: { product_id: id },
    throwOnError: true,
  });

  return result.data;
};

export const deleteProduct = async (id: string): Promise<void> => {
  await deleteProductApiProductsProductIdDelete({
    path: { product_id: id },
    throwOnError: true,
  });
};

export const updateProduct = async (
  id: string,
  body: UpdateProductRequest,
): Promise<ProductOutput> => {
  const result = await updateProductApiProductsProductIdPatch({
    path: { product_id: id },
    body,
    throwOnError: true,
  });

  return result.data;
};
