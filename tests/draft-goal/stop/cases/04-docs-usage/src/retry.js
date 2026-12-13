'use strict'

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function retry(fn, { attempts = 3, delayMs = 100 } = {}) {
  let lastError
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn(i)
    } catch (err) {
      lastError = err
      if (i < attempts) await sleep(delayMs * i)
    }
  }
  throw lastError
}

module.exports = retry
