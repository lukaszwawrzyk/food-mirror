import {
  changePasswordApiAuthChangePasswordPostMutation,
  readProfileApiMeGetQueryKey,
} from "../../../../../api/gen/@tanstack/react-query.gen";
import type { ChangePasswordRequest } from "../../../../../api/gen/types.gen";
import { useApiMutation } from "../../../../../core/query/useApiMutation";
import { useInvalidateQuery } from "../../../../../core/query/useInvalidateQuery";
import { useApiErrorToast } from "../../../../../shared/errors/useApiErrorToast";

interface UseChangePasswordOptions {
  onSuccess?: () => Promise<void> | void;
}

export const useChangePassword = (options?: UseChangePasswordOptions) => {
  const invalidateProfile = useInvalidateQuery(() =>
    readProfileApiMeGetQueryKey()
  );
  const showApiErrorToast = useApiErrorToast();

  return useApiMutation(
    () =>
      changePasswordApiAuthChangePasswordPostMutation({
        meta: { entity: "auth" },
      }),
    (payload: ChangePasswordRequest) => ({
      body: payload,
    }),
    {
      onSuccess: async () => {
        await invalidateProfile();
        await options?.onSuccess?.();
      },
      onError: (error) => {
        showApiErrorToast(error);
      },
    }
  );
};
