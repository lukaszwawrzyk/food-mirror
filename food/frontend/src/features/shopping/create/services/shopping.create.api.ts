import {
  createShoppingListApiShoppingPost,
  getProductApiProductsProductIdGet,
  getUnpurchasedItemsApiShoppingLatestItemsUnpurchasedGet,
} from '../../../../api/gen/sdk.gen';
import type {
  CreateShoppingListRequest,
  ProductOutput,
  UnpurchasedItemsResponse,
} from '../../../../api/gen/types.gen';

export const fetchUnpurchasedItems = async (): Promise<UnpurchasedItemsResponse> => {
  const result = await getUnpurchasedItemsApiShoppingLatestItemsUnpurchasedGet({
    throwOnError: true,
  });

  return result.data;
};

export const fetchProductsByIds = async (ids: string[]): Promise<ProductOutput[]> => {
  const uniqueIds = Array.from(
    new Set(ids.filter((id) => typeof id === 'string' && id.trim().length > 0)),
  );

  if (uniqueIds.length === 0) {
    return [];
  }

  const products = await Promise.all(
    uniqueIds.map(async (productId) => {
      const response = await getProductApiProductsProductIdGet({
        path: { product_id: productId },
        throwOnError: true,
      });
      return response.data;
    }),
  );

  return products;
};

export const createShoppingList = async (payload: CreateShoppingListRequest): Promise<void> => {
  await createShoppingListApiShoppingPost({
    body: payload,
    throwOnError: true,
  });
};
