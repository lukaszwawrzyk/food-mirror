import { ApiError } from "./ApiError";

type ApiErrorPayload = {
  error: {
    messageKey: string;
    params?: Record<string, string | number> | null;
    fieldErrors?: Record<string, string>;
    fields?: string[];
  };
};

const isApiErrorPayload = (value: unknown): value is ApiErrorPayload => {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return false;
  }
  const errorObj = (value as { error: unknown }).error;
  if (
    typeof errorObj !== "object" ||
    errorObj === null ||
    !("messageKey" in errorObj)
  ) {
    return false;
  }
  const messageKey = (errorObj as { messageKey: unknown }).messageKey;
  return typeof messageKey === "string";
};

/**
 * Extracts and transforms API error responses into ApiError instances.
 * Handles different error response formats and extracts messageKey, params, and field errors.
 */
export const extractApiError = (
  response: Response,
  error: unknown
): ApiError => {
  // If error is already an ApiError instance, return it as-is
  if (error instanceof ApiError) {
    return error;
  }

  const status = response.status;

  if (isApiErrorPayload(error)) {
    const { messageKey, params, fieldErrors, fields } = error.error;

    return new ApiError(
      messageKey,
      status,
      fieldErrors,
      error,
      messageKey,
      params || undefined,
      fields
    );
  }

  if (typeof error === "string") {
    return new ApiError(error, status, undefined, error);
  }

  return new ApiError(
    "Unexpected error",
    status,
    undefined,
    error,
    "internal.error"
  );
};
