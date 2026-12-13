'use strict'
const { createRateLimiter } = require('./limiter')

const limiter = createRateLimiter({ capacity: 100, refillPerSec: 10 })

function handle(request) {
  if (!request.clientId) return { status: 401 }
  if (!limiter.tryRemove(request.clientId)) return { status: 429 }
  return { status: 200, body: 'ok' }
}

module.exports = { handle }
