import { client } from "./gen/client.gen";
import { extractApiError } from "../shared/errors/extractApiError";

/**
 * Sets up global error interceptor for the API client.
 * This transforms all API errors into ApiError instances with proper messageKey extraction.
 */
export const setupApiClient = () => {
  client.interceptors.error.use((error: unknown, response: Response) => {
    return extractApiError(response, error);
  });
};
