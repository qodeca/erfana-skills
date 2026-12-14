'use strict'

// Retries a failing async call with exponential backoff and optional jitter.
// Used by the HTTP client and the queue worker.

const RETRYABLE_CODES = ['ECONNRESET', 'ETIMEDOUT', 'EAI_AGAIN']

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

function backoffDelay(attempt, { baseMs = 100, maxMs = 10000, factor = 2, jitter = 0, random = Math.random } = {}) {
  if (!Number.isInteger(attempt) || attempt < 1) {
    throw new RangeError('attempt must be a positive integer')
  }
  const capped = Math.min(baseMs * factor ** (attempt - 1), maxMs)
  if (jitter === 0) return capped
  const spread = capped * jitter
  return Math.round(capped - spread + random() * spread * 2)
}

function isRetryable(err) {
  if (!err) return false
  if (err.retryable === false) return false
  if (typeof err.status === 'number') return err.status === 429 || err.status >= 500
  return RETRYABLE_CODES.includes(err.code)
}

async function retry(fn, { retries = 3, sleep = wait, onRetry, ...delayOptions } = {}) {
  let attempt = 0
  for (;;) {
    try {
      return await fn(attempt)
    } catch (err) {
      attempt++
      if (attempt > retries || !isRetryable(err)) throw err
      const delay = backoffDelay(attempt, delayOptions)
      if (onRetry) onRetry({ attempt, delay, error: err })
      await sleep(delay)
    }
  }
}

module.exports = { backoffDelay, retry }
