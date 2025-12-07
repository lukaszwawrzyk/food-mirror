import {
  changeItemAmountApiShoppingLatestItemsAmountPost,
  changeItemBoughtStatusApiShoppingLatestItemsBoughtPost,
  changeUncataloguedItemNameApiShoppingLatestItemsUncataloguedNamePatch,
  createShoppingListApiShoppingPost,
  deleteShoppingListApiShoppingLatestDelete,
  getShoppingListApiShoppingLatestGet,
  removeItemApiShoppingLatestItemsRemovePost,
  resetItemAmountApiShoppingLatestItemsAmountResetPost,
  resetShoppingListApiShoppingLatestResetPost,
} from '../../../api/gen/sdk.gen';
import type {
  ChangeItemAmountRequest,
  ChangeItemBoughtStatusRequest,
  ChangeUncataloguedItemNameRequest,
  CreateShoppingListRequest,
  RemoveItemRequest,
  ResetItemAmountRequest,
  ShoppingListViewOutput,
} from '../../../api/gen/types.gen';

export type ChangeItemBoughtStatusPayload = ChangeItemBoughtStatusRequest;
export type CreateShoppingListPayload = CreateShoppingListRequest;
export type ChangeItemAmountPayload = ChangeItemAmountRequest;
export type ResetItemAmountPayload = ResetItemAmountRequest;
export type RemoveItemPayload = RemoveItemRequest;
export type ChangeUncataloguedItemNamePayload = ChangeUncataloguedItemNameRequest;

export const getLatestShoppingList = async (shopId?: string): Promise<ShoppingListViewOutput | null> => {
  const result = await getShoppingListApiShoppingLatestGet({
    query: shopId ? { shop_id: shopId } : undefined,
    throwOnError: true,
  });

  return result.data ?? null;
};

export const changeItemBoughtStatus = async (
  payload: ChangeItemBoughtStatusPayload,
): Promise<void> => {
  await changeItemBoughtStatusApiShoppingLatestItemsBoughtPost({
    body: payload,
    throwOnError: true,
  });
};

export const resetLatestShoppingList = async (): Promise<void> => {
  await resetShoppingListApiShoppingLatestResetPost({
    throwOnError: true,
  });
};

export const deleteLatestShoppingList = async (): Promise<void> => {
  await deleteShoppingListApiShoppingLatestDelete({
    throwOnError: true,
  });
};

export const createLatestShoppingList = async (
  payload: CreateShoppingListPayload,
): Promise<void> => {
  await createShoppingListApiShoppingPost({
    body: payload,
    throwOnError: true,
  });
};

export const changeLatestItemAmount = async (payload: ChangeItemAmountPayload): Promise<void> => {
  await changeItemAmountApiShoppingLatestItemsAmountPost({
    body: payload,
    throwOnError: true,
  });
};

export const resetLatestItemAmount = async (payload: ResetItemAmountPayload): Promise<void> => {
  await resetItemAmountApiShoppingLatestItemsAmountResetPost({
    body: payload,
    throwOnError: true,
  });
};

export const removeLatestItem = async (payload: RemoveItemPayload): Promise<void> => {
  await removeItemApiShoppingLatestItemsRemovePost({
    body: payload,
    throwOnError: true,
  });
};

export const changeUncataloguedItemName = async (
  payload: ChangeUncataloguedItemNamePayload,
): Promise<void> => {
  await changeUncataloguedItemNameApiShoppingLatestItemsUncataloguedNamePatch({
    body: payload,
    throwOnError: true,
  });
};
