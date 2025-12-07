import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createStorageLocation,
  deleteStorageLocation,
  getStorageLocation,
  listStorageLocations,
  updateStorageLocation,
} from './locations.api';
import type {
  CreateStorageLocationRequest,
  StorageLocation,
  UpdateStorageLocationRequest,
} from '../../../../api/gen/types.gen';

export const STORAGE_LOCATIONS_QUERY_KEY = ['storage-locations'] as const;

export const useStorageLocations = () => {
  return useQuery<StorageLocation[]>({
    queryKey: STORAGE_LOCATIONS_QUERY_KEY,
    queryFn: () => listStorageLocations(),
    staleTime: 30_000,
  });
};

export const useStorageLocationById = (id: string | null, options?: { enabled?: boolean }) => {
  return useQuery<StorageLocation>({
    queryKey: [...STORAGE_LOCATIONS_QUERY_KEY, id],
    queryFn: () => getStorageLocation(id as string),
    enabled: Boolean(id) && (options?.enabled ?? true),
    staleTime: 30_000,
  });
};

export const useCreateStorageLocation = () => {
  const queryClient = useQueryClient();
  return useMutation<StorageLocation, unknown, CreateStorageLocationRequest>({
    mutationFn: (body) => createStorageLocation(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STORAGE_LOCATIONS_QUERY_KEY });
    },
  });
};

export const useUpdateStorageLocation = () => {
  const queryClient = useQueryClient();
  return useMutation<StorageLocation, unknown, { id: string; body: UpdateStorageLocationRequest }>({
    mutationFn: ({ id, body }) => updateStorageLocation(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STORAGE_LOCATIONS_QUERY_KEY });
    },
  });
};

export const useDeleteStorageLocation = () => {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => deleteStorageLocation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STORAGE_LOCATIONS_QUERY_KEY });
    },
  });
};
