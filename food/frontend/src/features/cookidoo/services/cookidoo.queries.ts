import { useMutation } from "@tanstack/react-query";

import { syncCookidoo } from "./cookidoo.api";
import type {
  CookidooSyncResult,
  SyncCookidooRequest,
} from "../../../api/gen/types.gen";

export const useSyncCookidooMutation = () => {
  return useMutation<CookidooSyncResult, Error, SyncCookidooRequest>({
    mutationFn: syncCookidoo,
  });
};
