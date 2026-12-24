import { isAxiosError } from 'axios';

/**
 * The API's error envelope is `{ statusCode, timestamp, path, method, message }`
 * (AllExceptionsFilter). `message` may be a string or, from ValidationPipe, an
 * array of strings. Pages surface it through `toast({ variant: 'destructive' })`.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong',
): string {
  if (isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) return message.join(', ');
    if (typeof message === 'string' && message.trim()) return message;
    if (!error.response)
      return 'Could not reach the server. Check your connection and try again.';
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** HTTP status of a failed request, or null when the request never reached the server. */
export function getApiErrorStatus(error: unknown): number | null {
  return isAxiosError(error) ? (error.response?.status ?? null) : null;
}
