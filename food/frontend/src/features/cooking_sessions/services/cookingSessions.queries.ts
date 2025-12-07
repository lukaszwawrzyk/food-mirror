import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApiErrorToast } from "../../../shared/errors/useApiErrorToast";
import type {
  AbortCookingSessionRequest,
  ConfirmCookingSessionRequest,
  PaginatedCookingSessions,
  StartCookingSessionRequest,
} from "../../../api/gen/types.gen";
import * as api from "./cookingSessions.api";
import type { ListCookingSessionsParams } from "./cookingSessions.api";

type CookingSessionsQueryKey = ["cooking-sessions", ListCookingSessionsParams];

const createQueryKey = (
  params: ListCookingSessionsParams
): CookingSessionsQueryKey => ["cooking-sessions", params];

export const useCookingSessions = (params: ListCookingSessionsParams) => {
  return useQuery<PaginatedCookingSessions>({
    queryKey: createQueryKey(params),
    queryFn: () => api.listCookingSessions(params),
    placeholderData: (previous) => previous,
    staleTime: 30_000,
  });
};

const useInvalidateCookingSessions = () => {
  const queryClient = useQueryClient();

  return () =>
    queryClient.invalidateQueries({ queryKey: ["cooking-sessions"] });
};

export const useStartCookingSession = () => {
  const invalidate = useInvalidateCookingSessions();
  const showApiError = useApiErrorToast();

  return useMutation({
    mutationFn: (body: StartCookingSessionRequest) =>
      api.startCookingSession(body),
    onSuccess: invalidate,
    onError: showApiError,
  });
};

export const useConfirmCookingSession = () => {
  const invalidate = useInvalidateCookingSessions();
  const showApiError = useApiErrorToast();

  return useMutation({
    mutationFn: (body: ConfirmCookingSessionRequest) =>
      api.confirmCookingSession(body),
    onSuccess: invalidate,
    onError: showApiError,
  });
};

export const useAbortCookingSession = () => {
  const invalidate = useInvalidateCookingSessions();
  const showApiError = useApiErrorToast();

  return useMutation({
    mutationFn: (body: AbortCookingSessionRequest) =>
      api.abortCookingSession(body),
    onSuccess: invalidate,
    onError: showApiError,
  });
};


