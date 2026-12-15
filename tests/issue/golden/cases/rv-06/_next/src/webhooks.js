'use strict'

const crypto = require('node:crypto')

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// Signs a payload so the receiver can check it came from us.
function sign(secret, body) {
  return 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex')
}

// Checks a signature from an incoming callback in constant time.
function verify(secret, body, signature) {
  const expected = Buffer.from(sign(secret, body))
  const given = Buffer.from(String(signature || ''))
  if (expected.length !== given.length) return false
  return crypto.timingSafeEqual(expected, given)
}

// Exponential backoff with jitter, so many failed deliveries do not all retry
// at the same moment. The jitter only spreads load.
function backoff(attempt, baseMs) {
  const exp = baseMs * 2 ** (attempt - 1)
  return Math.round(exp / 2 + Math.random() * (exp / 2))
}

// Delivers one event. Makes up to `retries + 1` attempts: the first try plus
// `retries` retries. Resolves with { ok, attempts, status }.
//   send(url, body, headers) -> Promise<{ status }>   (injected; fetch in production)
async function deliver(url, event, { secret, send, retries = 3, baseMs = 500 } = {}) {
  if (typeof send !== 'function') throw new TypeError('send is required')
  const body = JSON.stringify(event)
  const headers = { 'content-type': 'application/json', 'x-signature': sign(secret, body) }
  let last = null
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      last = await send(url, body, headers)
      if (last.status >= 200 && last.status < 300) return { ok: true, attempts: attempt, status: last.status }
      if (last.status >= 400 && last.status < 500 && last.status !== 429) return { ok: false, attempts: attempt, status: last.status }
    } catch (err) {
      last = { status: 0, error: err.message }
    }
    if (attempt <= retries) await sleep(backoff(attempt, baseMs))
  }
  return { ok: false, attempts: retries + 1, status: last ? last.status : 0 }
}

module.exports = { deliver, sign, verify, backoff }
