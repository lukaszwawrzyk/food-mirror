import { ApiError } from "../../shared/errors/ApiError";

export const isNetworkError = (error: unknown): boolean => {
  // Browser network failures (fetch failures, CORS, etc.)
  if (error instanceof TypeError) {
    return true;
  }

  // DOM network errors
  if (typeof DOMException !== "undefined" && error instanceof DOMException) {
    return error.name === "NetworkError" || error.name === "AbortError";
  }

  // API errors indicating backend unavailability
  if (error instanceof ApiError) {
    // 5xx server errors indicate backend is down or unreachable
    if (error.status >= 500 && error.status < 600) {
      return true;
    }

    // 0 status typically means network failure before reaching server
    if (error.status === 0) {
      return true;
    }
  }

  // Check for timeout errors in the error message
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    if (
      message.includes("timeout") ||
      message.includes("network request failed") ||
      message.includes("failed to fetch")
    ) {
      return true;
    }
  }

  return false;
};
