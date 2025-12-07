import {
  createRecipeTemplateApiRecipeTemplatesPost,
  deleteRecipeTemplateApiRecipeTemplatesTemplateIdDelete,
  getRecipeTemplateApiRecipeTemplatesTemplateIdGet,
  updateRecipeTemplateApiRecipeTemplatesTemplateIdPatch,
  getProductApiProductsProductIdGet,
  listProductsApiProductsGet,
} from '../../../../api/gen/sdk.gen';
import type {
  CreateRecipeTemplateRequest,
  ProductOutput,
  RecipeTemplateDetailView,
  UpdateRecipeTemplateRequest,
} from '../../../../api/gen/types.gen';

export const getRecipeTemplate = async (
  templateId: string,
): Promise<RecipeTemplateDetailView> => {
  const result = await getRecipeTemplateApiRecipeTemplatesTemplateIdGet({
    path: { template_id: templateId },
    throwOnError: true,
  });

  return result.data;
};

export const createRecipeTemplate = async (
  body: CreateRecipeTemplateRequest,
): Promise<RecipeTemplateDetailView> => {
  const result = await createRecipeTemplateApiRecipeTemplatesPost({
    body,
    throwOnError: true,
  });

  return result.data;
};

export const updateRecipeTemplate = async (
  templateId: string,
  body: UpdateRecipeTemplateRequest,
): Promise<RecipeTemplateDetailView> => {
  const result = await updateRecipeTemplateApiRecipeTemplatesTemplateIdPatch({
    path: { template_id: templateId },
    body,
    throwOnError: true,
  });

  return result.data;
};

export const deleteRecipeTemplate = async (templateId: string): Promise<void> => {
  await deleteRecipeTemplateApiRecipeTemplatesTemplateIdDelete({
    path: { template_id: templateId },
    throwOnError: true,
  });
};

export const fetchProductsByIds = async (productIds: string[]): Promise<ProductOutput[]> => {
  const uniqueIds = Array.from(
    new Set(productIds.filter((id) => typeof id === 'string' && id.trim().length > 0)),
  );

  if (uniqueIds.length === 0) {
    return [];
  }

  const products = await Promise.all(
    uniqueIds.map(async (productId) => {
      const result = await getProductApiProductsProductIdGet({
        path: { product_id: productId },
        throwOnError: true,
      });

      return result.data;
    }),
  );

  return products;
};

export interface ProductSearchParams {
  query: string;
  limit?: number;
}

export const searchProducts = async ({ query, limit = 20 }: ProductSearchParams): Promise<ProductOutput[]> => {
  const result = await listProductsApiProductsGet({
    query: {
      page: 1,
      page_size: limit,
      sort_by: 'name',
      sort_order: 'asc',
      query: query.trim().length > 0 ? query.trim() : undefined,
      include_archived: false,
    },
    throwOnError: true,
  });

  return result.data.items;
};
