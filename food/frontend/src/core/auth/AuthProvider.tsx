import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
  changePasswordApiAuthChangePasswordPost,
  deleteUserSessionApiMeSessionsSessionIdDelete,
  loginApiAuthLoginPost,
  logoutAllApiAuthLogoutAllPost,
  logoutApiAuthLogoutPost,
  registerApiAuthRegisterPost,
  softDeleteAccountApiMeDeletePost,
  updateProfileApiMePatch,
} from '../../api/gen/sdk.gen';
import { readProfileApiMeGetQueryKey } from '../../api/gen/@tanstack/react-query.gen';
import type {
  AuthResultResponse,
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  UserProfile,
  UserSessionResponse,
} from '../../api/gen/types.gen';

import { createAuthFetch, configureAuthFetch, triggerRefresh } from './authFetch';
import { tokenStorage } from './tokenStorage';
import { extractApiError } from '../../shared/errors/extractApiError';
import { useTranslation } from '../i18n';

interface AuthState {
  status: 'initializing' | 'authenticated' | 'unauthenticated';
  user: UserProfile | null;
  session: UserSessionResponse | null;
}

export interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (payload: LoginRequest, remember: boolean) => Promise<AuthResultResponse>;
  register: (payload: RegisterRequest, remember: boolean) => Promise<AuthResultResponse>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  softDeleteAccount: () => Promise<void>;
  refreshSession: () => Promise<AuthResultResponse>;
  updateProfile: (payload: UpdateProfileRequest) => Promise<UserProfile>;
  changePassword: (payload: ChangePasswordRequest) => Promise<void>;
  revokeSession: (sessionId: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const INITIAL_STATE: AuthState = {
  status: 'initializing',
  user: null,
  session: null,
};

const REFRESH_MAX_RETRIES = 5;
const REFRESH_INITIAL_DELAY_MS = 500;
const REFRESH_MAX_DELAY_MS = 8000;

const assertSuccess = <TData, TError>(result: {
  data?: TData;
  error?: TError;
  response: Response;
}): TData => {
  if (result.data !== undefined) {
    return result.data;
  }
  if (result.response.status === 204) {
    return undefined as TData;
  }
  throw extractApiError(result.response, result.error);
};

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>(INITIAL_STATE);
  const lastRefreshFailureAtRef = useRef<number | null>(null);

  const commitAuthResult = useCallback(
    (authResult: AuthResultResponse, remember?: boolean) => {
      if (typeof remember === 'boolean') {
        tokenStorage.setPersist(remember);
      }
      tokenStorage.setTokens(authResult.tokens);
      setState({
        status: 'authenticated',
        user: authResult.user,
        session: authResult.userSession,
      });
      queryClient.setQueryData(readProfileApiMeGetQueryKey(), authResult.user);
    },
    [queryClient],
  );

  const resetState = useCallback(() => {
    tokenStorage.clear();
    setState({ status: 'unauthenticated', user: null, session: null });
    queryClient.removeQueries({ queryKey: readProfileApiMeGetQueryKey() });
  }, [queryClient]);

  const handleRefreshFailure = useCallback((_error: unknown = undefined) => {
    const now = Date.now();
    const last = lastRefreshFailureAtRef.current;
    if (last && now - last < 5000) {
      return;
    }
    lastRefreshFailureAtRef.current = now;
    toast.error(t('auth.session.refreshRetry'));
  }, [t]);

  const originalFetch = useMemo(() => globalThis.fetch.bind(globalThis), []);
  const fetchWithAuth = useMemo(() => createAuthFetch(originalFetch), [originalFetch]);

  useEffect(() => {
    configureAuthFetch({
      onRefreshSuccess: (result) => {
        commitAuthResult(result);
      },
      onUnauthorized: () => {
        resetState();
      },
      onRefreshFailure: handleRefreshFailure,
    });
    globalThis.fetch = fetchWithAuth;
    return () => {
      globalThis.fetch = originalFetch;
    };
  }, [commitAuthResult, fetchWithAuth, handleRefreshFailure, originalFetch, resetState]);

  useEffect(() => {
    const storedRefresh = tokenStorage.hydrate();
    if (!storedRefresh) {
      setState((previous) => ({ ...previous, status: 'unauthenticated' }));
      return;
    }

    let isCancelled = false;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;

    const clearRetryTimeout = () => {
      if (retryTimeout) {
        clearTimeout(retryTimeout);
        retryTimeout = null;
      }
    };

    const attemptRefresh = async (attempt = 0): Promise<void> => {
      try {
        const result = await triggerRefresh();
        clearRetryTimeout();
        if (!isCancelled) {
          commitAuthResult(result);
        }
      } catch (error) {
        if (error instanceof Error && attempt < REFRESH_MAX_RETRIES) {
          const nextAttempt = attempt + 1;
          const delay = Math.min(
            REFRESH_INITIAL_DELAY_MS * 2 ** attempt,
            REFRESH_MAX_DELAY_MS,
          );
          retryTimeout = setTimeout(() => {
            retryTimeout = null;
            if (!isCancelled) {
              void attemptRefresh(nextAttempt);
            }
          }, delay);
          return;
        }

        clearRetryTimeout();
        if (!isCancelled) {
          resetState();
        }
      }
    };

    void attemptRefresh();

    return () => {
      isCancelled = true;
      clearRetryTimeout();
    };
  }, [commitAuthResult, resetState]);

  const login = useCallback<
    AuthContextValue['login']
  >(async (payload, remember) => {
    tokenStorage.setPersist(remember);
    const result = await loginApiAuthLoginPost({
      body: payload,
      throwOnError: false,
    });
    const data = assertSuccess(result);
    commitAuthResult(data, remember);
    return data;
  }, [commitAuthResult]);

  const register = useCallback<
    AuthContextValue['register']
  >(async (payload, remember) => {
    tokenStorage.setPersist(remember);
    const result = await registerApiAuthRegisterPost({
      body: payload,
      throwOnError: false,
    });
    const data = assertSuccess(result);
    commitAuthResult(data, remember);
    return data;
  }, [commitAuthResult]);

  const logout = useCallback(async () => {
    try {
      await logoutApiAuthLogoutPost({ throwOnError: false });
    } finally {
      resetState();
    }
  }, [resetState]);

  const logoutAll = useCallback(async () => {
    try {
      await logoutAllApiAuthLogoutAllPost({ throwOnError: false });
    } finally {
      resetState();
    }
  }, [resetState]);

  const softDeleteAccount = useCallback(async () => {
    const result = await softDeleteAccountApiMeDeletePost({ throwOnError: false });
    assertSuccess(result);
    resetState();
  }, [resetState]);

  const refreshSession = useCallback(async () => {
    const result = await triggerRefresh();
    commitAuthResult(result);
    return result;
  }, [commitAuthResult]);

  const updateProfile = useCallback<
    AuthContextValue['updateProfile']
  >(async (payload) => {
    const result = await updateProfileApiMePatch({
      body: payload,
      throwOnError: false,
    });
    const data = assertSuccess(result);
    setState((previous) => {
      if (previous.status !== 'authenticated') {
        return previous;
      }
      return { ...previous, user: data };
    });
    queryClient.setQueryData(readProfileApiMeGetQueryKey(), data);
    return data;
  }, [queryClient]);

  const changePassword = useCallback(async (payload: ChangePasswordRequest) => {
    const result = await changePasswordApiAuthChangePasswordPost({
      body: payload,
      throwOnError: false,
    });
    assertSuccess(result);
  }, []);

  const revokeSession = useCallback(async (sessionId: string) => {
    const result = await deleteUserSessionApiMeSessionsSessionIdDelete({
      path: { session_id: sessionId },
      throwOnError: false,
    });
    assertSuccess(result);
  }, []);

  const contextValue = useMemo<AuthContextValue>(() => ({
    ...state,
    isAuthenticated: state.status === 'authenticated',
    isInitializing: state.status === 'initializing',
    login,
    register,
    logout,
    logoutAll,
    softDeleteAccount,
    refreshSession,
    updateProfile,
    changePassword,
    revokeSession,
  }), [changePassword, login, logout, logoutAll, refreshSession, register, revokeSession, softDeleteAccount, state, updateProfile]);

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};
