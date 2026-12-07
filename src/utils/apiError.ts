import axios from 'axios';

export interface ParsedApiError {
  message: string;
  isNetworkError: boolean;
  status?: number;
}

export function extractApiErrorMessage(
  error: unknown,
  fallbackMessage: string = 'Something went wrong while communicating with the server.'
): ParsedApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    if (!error.response) {
      return {
        message:
          'Unable to reach the StayEase backend server. Please verify the API service is running and accessible.',
        isNetworkError: true,
      };
    }

    const data = error.response.data as Record<string, unknown> | string | undefined;
    if (typeof data === 'string' && data.trim().length > 0) {
      return { message: data, isNetworkError: false, status };
    }

    if (data && typeof data === 'object') {
      const serverMsg =
        (typeof data.message === 'string' && data.message) ||
        (typeof data.error === 'string' && data.error) ||
        (typeof data.detail === 'string' && data.detail);
      if (serverMsg) {
        return { message: serverMsg, isNetworkError: false, status };
      }
    }

    if (status === 401) {
      return {
        message: 'Your session is invalid or has expired. Please sign in again.',
        isNetworkError: false,
        status,
      };
    }
    if (status === 403) {
      return {
        message: 'You do not have permission to perform this action.',
        isNetworkError: false,
        status,
      };
    }
    if (status === 404) {
      return {
        message: 'The requested resource could not be found.',
        isNetworkError: false,
        status,
      };
    }
    if (status && status >= 500) {
      return {
        message: 'The server encountered an internal error. Please try again shortly.',
        isNetworkError: false,
        status,
      };
    }

    return { message: fallbackMessage, isNetworkError: false, status };
  }

  if (error instanceof Error && error.message) {
    return { message: error.message, isNetworkError: false };
  }

  return { message: fallbackMessage, isNetworkError: false };
}
