import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
  getUserSessionsApiMeSessionsGetOptions,
  getUserSessionsApiMeSessionsGetQueryKey,
} from '../../../../../api/gen/@tanstack/react-query.gen';
import { useAuth } from '../../../../../core/auth/useAuth';
import { useTranslation } from '../../../../../core/i18n';
import { useApiErrorToast } from '../../../../../shared/errors/useApiErrorToast';
import { createSessionViewModel, type SessionViewModel } from '../types';

export interface UseSessionsResult {
  sessions: SessionViewModel[] | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => Promise<void>;
  revokeSession: (session: SessionViewModel) => Promise<void>;
  revokeMutationPending: boolean;
  logoutAll: () => Promise<void>;
  logoutAllPending: boolean;
}

export const useSessions = (): UseSessionsResult => {
  const queryClient = useQueryClient();
  const { session: currentSession, revokeSession, logoutAll } = useAuth();
  const { t } = useTranslation();
  const showApiError = useApiErrorToast();

  const currentSessionId = currentSession?.id ?? null;

  const sessionsQuery = useQuery(getUserSessionsApiMeSessionsGetOptions());

  const sessions = React.useMemo(() => {
    if (!sessionsQuery.data) {
      return undefined;
    }
    return sessionsQuery.data.map((item) => createSessionViewModel(item, currentSessionId));
  }, [sessionsQuery.data, currentSessionId]);

  const revokeMutation = useMutation({
    mutationFn: async (target: SessionViewModel) => {
      await revokeSession(target.id);
    },
    onSuccess: async () => {
      toast.success(t('sessions.toasts.revoked'));
      await queryClient.invalidateQueries({ queryKey: getUserSessionsApiMeSessionsGetQueryKey() });
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      await logoutAll();
    },
    onSuccess: () => {
      toast.success(t('sessions.toasts.logoutAllSuccess'));
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  const handleRefetch = React.useCallback(async () => {
    await sessionsQuery.refetch();
  }, [sessionsQuery]);

  const handleRevoke = React.useCallback(
    async (target: SessionViewModel) => {
      await revokeMutation.mutateAsync(target);
    },
    [revokeMutation],
  );

  const handleLogoutAll = React.useCallback(async () => {
    await logoutAllMutation.mutateAsync();
  }, [logoutAllMutation]);

  return {
    sessions,
    isLoading: sessionsQuery.isLoading,
    isFetching: sessionsQuery.isFetching,
    isError: sessionsQuery.isError,
    error: sessionsQuery.error,
    refetch: handleRefetch,
    revokeSession: handleRevoke,
    revokeMutationPending: revokeMutation.isPending,
    logoutAll: handleLogoutAll,
    logoutAllPending: logoutAllMutation.isPending,
  };
};
