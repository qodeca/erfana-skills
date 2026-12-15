'use strict'

const { AuthError } = require('./auth')
const { ValidationError } = require('./validate')

// Maps HTTP-like requests ({ method, path, user, body, query }) onto the services.
function createRouter({ inventory, orders }) {
  const routes = [
    ['GET', /^\/orders$/, (req) => orders.listOrders(req.user, req.query || {})],
    ['GET', /^\/orders\/([A-Z0-9-]+)$/, (req, id) => orders.view(req.user, id)],
    ['POST', /^\/orders$/, (req) => orders.createOrder(req.user, req.body.lines, req.body)],
    ['POST', /^\/orders\/([A-Z0-9-]+)\/place$/, (req, id) => orders.place(id, req.user)],
    ['POST', /^\/orders\/([A-Z0-9-]+)\/cancel$/, (req, id) => orders.cancel(id, req.user, req.body && req.body.reason)],
    ['POST', /^\/orders\/([A-Z0-9-]+)\/refund$/, (req, id) => orders.refund(id, req.user, req.body.amountMinor, req.body.reason)],
    ['GET', /^\/stock\/([A-Z0-9-]+)$/, (req, sku) => ({ sku, available: inventory.totalAvailable(sku) })],
  ]

  return function handle(req) {
    for (const [method, pattern, fn] of routes) {
      if (req.method !== method) continue
      const m = pattern.exec(req.path)
      if (!m) continue
      try {
        return { status: 200, body: fn(req, ...m.slice(1)) }
      } catch (err) {
        if (err instanceof AuthError || err instanceof ValidationError || err.status) {
          return { status: err.status || 400, body: { error: err.message } }
        }
        return { status: 500, body: { error: 'internal error' } }
      }
    }
    return { status: 404, body: { error: 'not found' } }
  }
}

module.exports = { createRouter }
