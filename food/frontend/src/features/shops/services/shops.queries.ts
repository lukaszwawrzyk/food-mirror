import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type {
  ShopListItemView,
  ShopView,
  CreateShopRequest,
  UpdateShopRequest,
} from '../../../api/gen/types.gen';
import {
  listShops,
  getShop,
  createShop,
  updateShop,
  deleteShop,
} from './shops.api';

export const shopsQueryKey = ['shops'] as const;
export const shopQueryKey = (shopId: string) => ['shops', shopId] as const;

export const useShopsQuery = () =>
  useQuery<ShopListItemView[]>({
    queryKey: shopsQueryKey,
    queryFn: listShops,
    staleTime: 60_000,
  });

export const useShopQuery = (shopId: string | undefined) =>
  useQuery<ShopView>({
    queryKey: shopQueryKey(shopId ?? ''),
    queryFn: () => getShop(shopId!),
    enabled: Boolean(shopId),
    staleTime: 60_000,
  });

export const useCreateShopMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<ShopView, Error, CreateShopRequest>({
    mutationFn: createShop,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shopsQueryKey });
    },
  });
};

export const useUpdateShopMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<ShopView, Error, { shopId: string; data: UpdateShopRequest }>({
    mutationFn: ({ shopId, data }) => updateShop(shopId, data),
    onSuccess: (updated) => {
      queryClient.setQueryData(shopQueryKey(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: shopsQueryKey });
    },
  });
};

export const useDeleteShopMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: deleteShop,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shopsQueryKey });
    },
  });
};

