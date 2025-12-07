import {
  createStorageLocationApiStorageLocationsPost,
  deleteStorageLocationApiStorageLocationsLocationIdDelete,
  getStorageLocationApiStorageLocationsLocationIdGet,
  listStorageLocationsApiStorageLocationsGet,
  updateStorageLocationApiStorageLocationsLocationIdPatch,
} from '../../../../api/gen/sdk.gen';
import type {
  CreateStorageLocationRequest,
  StorageLocation,
  UpdateStorageLocationRequest,
} from '../../../../api/gen/types.gen';

export const listStorageLocations = async (): Promise<StorageLocation[]> => {
  const result = await listStorageLocationsApiStorageLocationsGet({
    throwOnError: true,
  });

  return result.data;
};

export const getStorageLocation = async (id: string): Promise<StorageLocation> => {
  const result = await getStorageLocationApiStorageLocationsLocationIdGet({
    path: { location_id: id },
    throwOnError: true,
  });

  return result.data;
};

export const createStorageLocation = async (
  body: CreateStorageLocationRequest,
): Promise<StorageLocation> => {
  const result = await createStorageLocationApiStorageLocationsPost({
    body,
    throwOnError: true,
  });

  return result.data;
};

export const updateStorageLocation = async (
  id: string,
  body: UpdateStorageLocationRequest,
): Promise<StorageLocation> => {
  const result = await updateStorageLocationApiStorageLocationsLocationIdPatch({
    path: { location_id: id },
    body,
    throwOnError: true,
  });

  return result.data;
};

export const deleteStorageLocation = async (id: string): Promise<void> => {
  await deleteStorageLocationApiStorageLocationsLocationIdDelete({
    path: { location_id: id },
    throwOnError: true,
  });
};
