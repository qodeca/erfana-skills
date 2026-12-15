'use strict'

const defaultSleep = ms => new Promise(resolve => setTimeout(resolve, ms))

async function retry(fn, { retries = 3, baseMs = 100, factor = 2, maxMs = 10000, shouldRetry = () => true, sleep = defaultSleep } = {}) {
  if (!Number.isInteger(retries) || retries < 0) throw new RangeError('retries must be a non-negative integer')
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn(attempt)
    } catch (err) {
      if (attempt >= retries + 1 || !shouldRetry(err)) throw err
      await sleep(Math.min(maxMs, baseMs * factor ** (attempt - 1)))
    }
  }
}

module.exports = { retry }
