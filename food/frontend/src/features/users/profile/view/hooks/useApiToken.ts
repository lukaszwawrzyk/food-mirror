import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { createApiTokenApiMeApiTokenPost, revokeApiTokenApiMeApiTokenDelete } from '../../../../../api/gen/sdk.gen';
import { getApiTokenApiMeApiTokenGetOptions, getApiTokenApiMeApiTokenGetQueryKey } from '../../../../../api/gen/@tanstack/react-query.gen';
import type { ApiTokenCreateResponse, ApiTokenInfo } from '../../../../../api/gen/types.gen';
import { useTranslation } from '../../../../../core/i18n';
import { useApiErrorToast } from '../../../../../shared/errors/useApiErrorToast';

interface UseApiTokenResult {
  info: ApiTokenInfo | undefined;
  isLoading: boolean;
  isFetching: boolean;
  lastToken: string | null;
  createToken: () => Promise<void>;
  revokeToken: () => Promise<void>;
  createPending: boolean;
  revokePending: boolean;
}

export const useApiToken = (): UseApiTokenResult => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const showApiError = useApiErrorToast();
  const [lastToken, setLastToken] = React.useState<string | null>(null);

  const query = useQuery(getApiTokenApiMeApiTokenGetOptions());

  const createMutation = useMutation<ApiTokenCreateResponse>({
    mutationFn: async () => {
      const result = await createApiTokenApiMeApiTokenPost({ throwOnError: true });
      return result.data;
    },
    onSuccess: (data) => {
      setLastToken(data.token);
      toast.success(t('profile.apiToken.created'));
      queryClient.setQueryData<ApiTokenInfo | undefined>(getApiTokenApiMeApiTokenGetQueryKey(), data.info);
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  const revokeMutation = useMutation<void>({
    mutationFn: async () => {
      await revokeApiTokenApiMeApiTokenDelete({ throwOnError: true });
    },
    onSuccess: () => {
      setLastToken(null);
      toast.success(t('profile.apiToken.revoked'));
      queryClient.setQueryData<ApiTokenInfo | undefined>(getApiTokenApiMeApiTokenGetQueryKey(), {
        isEnabled: false,
        tokenPrefix: null,
        issuedAt: null,
        lastUsedAt: null,
      });
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  const handleCreate = React.useCallback(async () => {
    await createMutation.mutateAsync();
  }, [createMutation]);

  const handleRevoke = React.useCallback(async () => {
    await revokeMutation.mutateAsync();
  }, [revokeMutation]);

  return {
    info: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    lastToken,
    createToken: handleCreate,
    revokeToken: handleRevoke,
    createPending: createMutation.isPending,
    revokePending: revokeMutation.isPending,
  };
};

export default useApiToken;

