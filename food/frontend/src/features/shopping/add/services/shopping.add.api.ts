import { addItemApiShoppingLatestItemsPost, listProductsApiProductsGet } from '../../../../api/gen/sdk.gen';
import type { AddItemRequest, ProductOutput } from '../../../../api/gen/types.gen';
import type { AddItemSubmitPayload } from '../shared/types';

interface SearchProductsParams {
  query: string;
  limit?: number;
}

const mapTargetToRequest = (target: AddItemSubmitPayload['target']): AddItemRequest['id'] => {
  if (target.type === 'product') {
    return { type: 'product', productId: target.productId };
  }

  return { type: 'uncatalogued', rawText: target.rawText };
};

export const addShoppingItem = async ({ target, amount }: AddItemSubmitPayload): Promise<void> => {
  const body: AddItemRequest = {
    id: mapTargetToRequest(target),
    ...(amount ? { amount } : {}),
  };

  await addItemApiShoppingLatestItemsPost({
    body,
    throwOnError: true,
  });
};

export const searchShoppingProducts = async ({
  query,
  limit = 10,
}: SearchProductsParams): Promise<ProductOutput[]> => {
  const response = await listProductsApiProductsGet({
    query: {
      page: 1,
      page_size: limit,
      sort_by: 'name',
      sort_order: 'asc',
      query,
    },
    throwOnError: true,
  });

  return response.data?.items ?? [];
};
