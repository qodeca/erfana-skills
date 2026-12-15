'use strict'

const fs = require('node:fs')
const db = require('../lib/db')
const queue = require('../lib/queue')
const { send, parseJson } = require('../lib/http')

const routes = [
  {
    method: 'POST',
    pattern: /^\/orders$/,
    handler({ res, user, body }) {
      const { company, items } = parseJson(body)
      if (typeof company !== 'string' || !company.trim() || company.length > 120) return send(res, 400, { error: 'company is required' })
      if (!Array.isArray(items) || items.length === 0 || items.length > 50) return send(res, 400, { error: 'items are required' })
      const order = db.createOrder(user.id, company.trim(), items.map(i => ({ sku: String(i.sku), qty: Math.max(1, Number.parseInt(i.qty, 10) || 1) })))
      queue.push({ type: 'invoice', orderId: order.id })
      send(res, 201, { id: order.id })
    },
  },
  {
    method: 'GET',
    pattern: /^\/orders\/(\d+)$/,
    handler({ res, user, params }) {
      const order = db.orders.get(Number(params[0]))
      if (!order || order.owner !== user.id) return send(res, 404, { error: 'not found' })
      send(res, 200, order)
    },
  },
  {
    method: 'GET',
    pattern: /^\/orders\/(\d+)\/invoice$/,
    handler({ res, user, params }) {
      const order = db.orders.get(Number(params[0]))
      if (!order || order.owner !== user.id || !order.invoice) return send(res, 404, { error: 'not found' })
      res.writeHead(200, { 'content-type': 'application/pdf' })
      fs.createReadStream(order.invoice).pipe(res)
    },
  },
]

module.exports = { routes }
