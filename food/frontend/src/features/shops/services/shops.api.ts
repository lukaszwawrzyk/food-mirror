import {
  listShopsApiShopsGet,
  createShopApiShopsPost,
  getShopApiShopsShopIdGet,
  updateShopApiShopsShopIdPut,
  deleteShopApiShopsShopIdDelete,
} from '../../../api/gen/sdk.gen';
import type {
  ShopListItemView,
  ShopView,
  CreateShopRequest,
  UpdateShopRequest,
} from '../../../api/gen/types.gen';

export const listShops = async (): Promise<ShopListItemView[]> => {
  const result = await listShopsApiShopsGet({
    throwOnError: true,
  });
  return result.data ?? [];
};

export const getShop = async (shopId: string): Promise<ShopView> => {
  const result = await getShopApiShopsShopIdGet({
    path: { shop_id: shopId },
    throwOnError: true,
  });
  return result.data;
};

export const createShop = async (data: CreateShopRequest): Promise<ShopView> => {
  const result = await createShopApiShopsPost({
    body: data,
    throwOnError: true,
  });
  return result.data;
};

export const updateShop = async (
  shopId: string,
  data: UpdateShopRequest,
): Promise<ShopView> => {
  const result = await updateShopApiShopsShopIdPut({
    path: { shop_id: shopId },
    body: data,
    throwOnError: true,
  });
  return result.data;
};

export const deleteShop = async (shopId: string): Promise<void> => {
  await deleteShopApiShopsShopIdDelete({
    path: { shop_id: shopId },
    throwOnError: true,
  });
};

