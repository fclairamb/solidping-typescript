/** Retry policy: exponential backoff with jitter. */

/** Never wait longer than this for a `Retry-After`, whatever the server says. */
export const MAX_RETRY_AFTER_MS = 60_000;
const BASE_DELAY_MS = 500;
const MAX_DELAY_MS = 8_000;

/** Swappable by the tests, so that they do not really wait. */
export const timers = {
  sleep: (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms)),
};

/**
 * 429 is always retried; 5xx only for methods that are safe to repeat. The API has no
 * idempotency key, so a POST that failed after the server received it must not be sent again:
 * only a 429 (the request was refused before any work) is retried for it.
 */
export function isRetryable(method: string, status: number): boolean {
  if (status === 429) return true;
  return status >= 500 && method.toUpperCase() !== 'POST';
}

/** Milliseconds to wait before retry number `attempt + 1` (`attempt` starts at 0). */
export function retryDelay(attempt: number, response?: Response): number {
  if (response?.status === 429) {
    const header = response.headers.get('Retry-After')?.trim() ?? '';
    const seconds = header !== '' ? Number(header) : Number.NaN;
    if (Number.isFinite(seconds)) return Math.min(Math.max(seconds * 1000, 0), MAX_RETRY_AFTER_MS);
    const date = Date.parse(header);
    if (!Number.isNaN(date)) return Math.min(Math.max(date - Date.now(), 0), MAX_RETRY_AFTER_MS);
  }
  const delay = Math.min(BASE_DELAY_MS * 2 ** attempt, MAX_DELAY_MS);
  return delay * (0.5 + Math.random() * 0.5);
}

/**
 * Call `send` until it succeeds or the retries are used up. A network error or a timeout is
 * rethrown after the last attempt (and at once for a POST); a retryable status is returned as is
 * after the last attempt.
 */
export async function sendWithRetries(
  send: () => Promise<Response>,
  method: string,
  maxRetries: number,
  onRetry?: (attempt: number, reason: string) => void,
): Promise<Response> {
  let attempt = 0;
  while (true) {
    let response: Response;
    try {
      response = await send();
    } catch (e) {
      // A POST is not retried on connection errors either: the server may have received it.
      if (attempt >= maxRetries || method.toUpperCase() === 'POST') throw e;
      onRetry?.(
        attempt,
        e instanceof Error && e.name === 'TimeoutError' ? 'timeout' : 'connection error',
      );
      await timers.sleep(retryDelay(attempt));
      attempt += 1;
      continue;
    }
    if (attempt < maxRetries && isRetryable(method, response.status)) {
      onRetry?.(attempt, `status ${response.status}`);
      await timers.sleep(retryDelay(attempt, response));
      attempt += 1;
      continue;
    }
    return response;
  }
}
