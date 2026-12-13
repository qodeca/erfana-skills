const SECOND = 1000;
const MINUTE = 60 * SECOND;

// Wait after failed attempt 1, 2, 3 and 4.
const WAITS = [30 * SECOND, 2 * MINUTE, 10 * MINUTE, 60 * MINUTE];

export const MAX_ATTEMPTS = WAITS.length + 1;

export function isDelivered(status) {
  return status >= 200 && status < 300;
}

export function isRetryable(status) {
  return status === 429 || (status >= 500 && status < 600);
}

function retryAfterMs(answer) {
  if (answer?.status !== 429 && answer?.status !== 503) return 0;
  const seconds = Number.parseInt(answer.headers?.['retry-after'], 10);
  return Number.isNaN(seconds) ? 0 : seconds * SECOND;
}

// How long to wait after the given failed attempt. The answer is undefined
// after a network error.
export function waitAfter(attempt, answer) {
  return Math.max(WAITS[attempt - 1], retryAfterMs(answer));
}
