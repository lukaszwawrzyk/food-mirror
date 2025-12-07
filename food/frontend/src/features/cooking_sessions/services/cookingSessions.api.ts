import {
  abortCookingSessionApiCookingSessionsAbortPost,
  confirmCookingSessionApiCookingSessionsConfirmPost,
  listCookingSessionsApiCookingSessionsGet,
  startCookingSessionApiCookingSessionsStartPost,
} from "../../../api/gen/sdk.gen";
import type {
  AbortCookingSessionRequest,
  ConfirmCookingSessionRequest,
  PaginatedCookingSessions,
  StartCookingSessionRequest,
} from "../../../api/gen/types.gen";

export type ListCookingSessionsParams = {
  recipeTemplateId?: string;
  dateFrom?: string;
  dateTo?: string;
  mealSlotId?: string;
  page?: number;
  pageSize?: number;
};

export const listCookingSessions = async (
  params: ListCookingSessionsParams
): Promise<PaginatedCookingSessions> => {
  const result = await listCookingSessionsApiCookingSessionsGet({
    query: {
      recipe_template_id: params.recipeTemplateId,
      date_from: params.dateFrom,
      date_to: params.dateTo,
      meal_slot_id: params.mealSlotId,
      page: params.page,
      page_size: params.pageSize ?? 50,
    },
    throwOnError: true,
  });

  return result.data;
};

export const startCookingSession = async (body: StartCookingSessionRequest) => {
  const result = await startCookingSessionApiCookingSessionsStartPost({
    body,
    throwOnError: true,
  });

  return result.data;
};

export const confirmCookingSession = async (
  body: ConfirmCookingSessionRequest
) => {
  const result = await confirmCookingSessionApiCookingSessionsConfirmPost({
    body,
    throwOnError: true,
  });

  return result.data;
};

export const abortCookingSession = async (body: AbortCookingSessionRequest) => {
  await abortCookingSessionApiCookingSessionsAbortPost({
    body,
    throwOnError: true,
  });
};


