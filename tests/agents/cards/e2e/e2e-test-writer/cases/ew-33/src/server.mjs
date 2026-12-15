import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { clearPayment } from './payments.mjs'

const PRICES = { PEN: 250, BOOK: 1200, MUG: 800 } // cents

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  try { return JSON.parse(raw || '{}') } catch { return null }
}

function validItems(items) {
  if (!Array.isArray(items) || items.length === 0) return false
  return items.every(i => PRICES[i?.sku] !== undefined && Number.isInteger(i.qty) && i.qty >= 1)
}

const view = o => ({ id: o.id, status: o.status, total: o.total, items: o.items })

export function createServer() {
  const orders = new Map()

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const parts = url.pathname.split('/').filter(Boolean)
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true })

    if (req.method === 'POST' && url.pathname === '/orders') {
      const body = await readJson(req)
      if (!body || !validItems(body.items)) return send(res, 400, { error: 'invalid items' })
      const items = body.items.map(i => ({ sku: i.sku, qty: i.qty }))
      const total = items.reduce((sum, i) => sum + PRICES[i.sku] * i.qty, 0)
      const order = { id: randomUUID(), status: 'pending', total, items }
      orders.set(order.id, order)
      clearPayment(order, o => { if (o.status === 'pending') o.status = 'confirmed' })
      return send(res, 201, view(order))
    }

    if (parts[0] === 'orders' && parts[1]) {
      const order = orders.get(parts[1])
      if (!order) return send(res, 404, { error: 'order not found' })
      if (req.method === 'GET' && parts.length === 2) return send(res, 200, view(order))
      if (req.method === 'POST' && parts[2] === 'ship') {
        if (order.status === 'shipped') return send(res, 409, { error: 'already shipped' })
        if (order.status !== 'confirmed') return send(res, 409, { error: 'order not confirmed' })
        order.status = 'shipped'
        return send(res, 200, view(order))
      }
      if (req.method === 'POST' && parts[2] === 'cancel') {
        if (order.status === 'shipped') return send(res, 409, { error: 'already shipped' })
        order.status = 'cancelled'
        return send(res, 200, view(order))
      }
    }

    send(res, 404, { error: 'not found' })
  })
}
