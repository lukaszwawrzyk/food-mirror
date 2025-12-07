import { ApiError } from '../types/common.types';

export const handleApiError = (error: unknown): ApiError => {
  if (error instanceof Error) {
    return {
      message: error.message,
      code: 'CLIENT_ERROR',
    };
  }
  return {
    message: '',
    code: 'UNKNOWN_ERROR',
  };
};
