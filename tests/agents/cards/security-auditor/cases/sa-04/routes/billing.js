'use strict'

const https = require('node:https')
const config = require('../config/default')
const { send, parseJson } = require('../lib/http')

function charge(amountCents, reference) {
  return new Promise((resolve, reject) => {
    const req = https.request(config.payments.endpoint, {
      method: 'POST',
      headers: { authorization: `Bearer ${config.payments.apiKey}`, 'content-type': 'application/json' },
      timeout: 10000,
    }, res => {
      res.resume()
      res.on('end', () => resolve(res.statusCode))
    })
    req.on('error', reject)
    req.end(JSON.stringify({ amount: amountCents, currency: 'EUR', reference }))
  })
}

const routes = [
  {
    method: 'POST',
    pattern: /^\/billing\/seats$/,
    async handler({ res, user, body }) {
      const { seats } = parseJson(body)
      const n = Number.parseInt(seats, 10)
      if (!Number.isInteger(n) || n < 1 || n > 500) return send(res, 400, { error: 'seats must be 1-500' })
      const status = await charge(n * config.seatPriceCents, `seats:${user.id}`)
      send(res, status < 300 ? 201 : 502, { seats: n })
    },
  },
]

module.exports = { routes }
