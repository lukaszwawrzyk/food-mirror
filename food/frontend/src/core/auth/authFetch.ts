import { refreshApiAuthRefreshPost } from "../../api/gen/sdk.gen";
import type { AuthResultResponse } from "../../api/gen/types.gen";

import { tokenStorage } from "./tokenStorage";
import { ApiError } from "../../shared/errors/ApiError";
import { setOnlineStatus } from "../offline/onlineManager";
import { isNetworkError } from "../offline/networkError";

type AuthFetchListeners = {
  onRefreshSuccess?: (result: AuthResultResponse) => void;
  onUnauthorized?: () => void;
  onRefreshFailure?: (error: unknown) => void;
};

const baseFetchImplementation = globalThis.fetch.bind(globalThis);

const listeners: AuthFetchListeners = {};

const AUTH_RETRY_HEADER = "x-auth-retried";

const getRequestPathname = (request: Request): string => {
  const origin =
    typeof window === "undefined" ? "http://localhost" : window.location.origin;
  return new URL(request.url, origin).pathname;
};

const shouldSkip = (request: Request): boolean => {
  const pathname = getRequestPathname(request);
  return (
    pathname.startsWith("/api/auth/login") ||
    pathname.startsWith("/api/auth/register") ||
    pathname.startsWith("/api/auth/refresh")
  );
};

let refreshPromise: Promise<AuthResultResponse> | null = null;

const REFRESH_RETRY_ATTEMPTS = 1;
const REFRESH_RETRY_INITIAL_DELAY_MS = 750;
const REFRESH_RETRY_MAX_DELAY_MS = 2000;

const wait = (duration: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, duration);
  });

const createTrackedFetch =
  (baseFetch: typeof fetch) =>
  async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    try {
      const response = await baseFetch(input, init);
      setOnlineStatus(true);
      return response;
    } catch (error) {
      if (isNetworkError(error)) {
        setOnlineStatus(false);
      }
      throw error;
    }
  };

export const triggerRefresh = async (): Promise<AuthResultResponse> => {
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    throw new Error("Missing refresh token");
  }

  if (!refreshPromise) {
    refreshPromise = refreshApiAuthRefreshPost({
      body: { refreshToken },
      throwOnError: true,
      fetch: createTrackedFetch(baseFetchImplementation),
    })
      .then(({ data }) => {
        tokenStorage.setTokens(data.tokens);
        listeners.onRefreshSuccess?.(data);
        return data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

const executeWithUpdatedToken = async (
  originalRequest: Request,
  baseFetch: typeof fetch
): Promise<Response> => {
  const accessToken = tokenStorage.getAccessToken();
  const retriedRequest = new Request(originalRequest, {
    headers: new Headers(originalRequest.headers),
  });
  retriedRequest.headers.set(AUTH_RETRY_HEADER, "true");
  if (accessToken) {
    retriedRequest.headers.set("Authorization", `Bearer ${accessToken}`);
  } else {
    retriedRequest.headers.delete("Authorization");
  }
  return baseFetch(retriedRequest);
};

export const configureAuthFetch = (options: AuthFetchListeners): void => {
  listeners.onRefreshSuccess = options.onRefreshSuccess;
  listeners.onUnauthorized = options.onUnauthorized;
  listeners.onRefreshFailure = options.onRefreshFailure;
};

const isRecoverableRefreshError = (error: unknown): boolean => {
  if (error instanceof ApiError) {
    return error.status >= 500 || error.status === 429;
  }
  if (error instanceof Error) {
    if (error.name === "TypeError") {
      return true;
    }
    if (error.name === "AbortError") {
      return true;
    }
  }
  if (typeof DOMException !== "undefined" && error instanceof DOMException) {
    return error.name === "AbortError";
  }
  return false;
};

const refreshWithRetry = async (attempts: number): Promise<void> => {
  if (attempts <= 0) {
    return;
  }

  let attempt = 0;
  let delay = REFRESH_RETRY_INITIAL_DELAY_MS;
  let lastError: unknown = null;

  while (attempt < attempts) {
    await wait(delay);
    try {
      await triggerRefresh();
      return;
    } catch (error) {
      lastError = error;
      if (!isRecoverableRefreshError(error)) {
        throw error;
      }
    }
    attempt += 1;
    delay = Math.min(delay * 2, REFRESH_RETRY_MAX_DELAY_MS);
  }

  if (lastError) {
    throw lastError;
  }
};

export const createAuthFetch = (baseFetch: typeof fetch): typeof fetch => {
  const trackedBaseFetch = createTrackedFetch(baseFetch);
  return async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const originalRequest =
      input instanceof Request ? input : new Request(input, init);
    const headers = new Headers(originalRequest.headers);
    const request = new Request(originalRequest, { headers });

    if (!shouldSkip(request)) {
      // If we don't yet have an access token but do have a refresh token
      // (common right after a full page reload), refresh first to avoid
      // sending an initial unauthorized request that would then be retried.
      let accessToken = tokenStorage.getAccessToken();
      if (!accessToken && tokenStorage.getRefreshToken()) {
        try {
          await triggerRefresh();
          accessToken = tokenStorage.getAccessToken();
        } catch {
          // If refresh fails here, we'll fall through and let the normal
          // 401 handling clear auth state below.
        }
      }

      if (accessToken) {
        request.headers.set("Authorization", `Bearer ${accessToken}`);
      }
    }

    const retryRequest = request.clone();

    const response = await trackedBaseFetch(request);

    if (
      response.status !== 401 ||
      request.headers.get(AUTH_RETRY_HEADER) === "true"
    ) {
      return response;
    }

    try {
      if (shouldSkip(request)) {
        throw new Error("Skip refresh for auth endpoint");
      }

      await triggerRefresh();
      return await executeWithUpdatedToken(retryRequest, trackedBaseFetch);
    } catch (initialError) {
      const hasRefreshToken = Boolean(tokenStorage.getRefreshToken());

      if (hasRefreshToken && isRecoverableRefreshError(initialError)) {
        if (REFRESH_RETRY_ATTEMPTS > 0) {
          try {
            await refreshWithRetry(REFRESH_RETRY_ATTEMPTS);
            return await executeWithUpdatedToken(retryRequest, trackedBaseFetch);
          } catch (retryError) {
            if (isRecoverableRefreshError(retryError)) {
              listeners.onRefreshFailure?.(retryError);
              return response;
            }
            tokenStorage.clear();
            listeners.onUnauthorized?.();
            return response;
          }
        } else {
          listeners.onRefreshFailure?.(initialError);
          return response;
        }
      }

      tokenStorage.clear();
      listeners.onUnauthorized?.();
      return response;
    }
  };
};
