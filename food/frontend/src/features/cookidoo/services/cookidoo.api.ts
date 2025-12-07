import { syncCookidooApiCookidooSyncPost } from "../../../api/gen/sdk.gen";
import type {
  CookidooSyncResult,
  SyncCookidooRequest,
} from "../../../api/gen/types.gen";

export const syncCookidoo = async (
  params: SyncCookidooRequest
): Promise<CookidooSyncResult> => {
  const result = await syncCookidooApiCookidooSyncPost({
    body: params,
    throwOnError: true,
  });

  return result.data;
};
