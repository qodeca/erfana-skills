import http from 'node:http'
import { publish } from './bus.mjs'

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  try { return JSON.parse(raw || '{}') } catch { return null }
}

const validPrice = p => typeof p === 'number' && Number.isFinite(p) && p > 0 && Math.abs(p * 100 - Math.round(p * 100)) < 1e-6

export function createServer() {
  const db = new Map([
    ['p-1', { id: 'p-1', name: 'Kettle', price: 39.9 }],
    ['p-2', { id: 'p-2', name: 'Toaster', price: 24.5 }],
    ['p-3', { id: 'p-3', name: 'Blender', price: 59 }],
    ['p-4', { id: 'p-4', name: 'Mixer', price: 24.5 }]
  ])
  const cache = new Map()
  const invalidate = ({ id }) => cache.delete(id)
  const view = p => ({ id: p.id, name: p.name, price: p.price, currency: 'EUR' })

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const parts = url.pathname.split('/').filter(Boolean)
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true })

    if (req.method === 'GET' && url.pathname === '/products') {
      const max = url.searchParams.has('maxPrice') ? Number(url.searchParams.get('maxPrice')) : Infinity
      const list = [...db.values()].filter(p => p.price <= max).sort((a, b) => a.price - b.price || a.id.localeCompare(b.id))
      return send(res, 200, list.map(view))
    }

    if (parts[0] === 'products' && parts[1] && parts.length === 2) {
      const id = parts[1]
      if (req.method === 'GET') {
        if (!cache.has(id)) {
          const p = db.get(id)
          if (!p) return send(res, 404, { error: 'unknown product' })
          cache.set(id, view(p))
        }
        return send(res, 200, cache.get(id))
      }
      if (req.method === 'PUT') {
        const p = db.get(id)
        if (!p) return send(res, 404, { error: 'unknown product' })
        const body = await readJson(req)
        if (!body || !validPrice(body.price)) return send(res, 400, { error: 'price must be a positive amount with at most 2 decimals' })
        p.price = body.price
        publish(invalidate, { id })
        return send(res, 200, view(p))
      }
    }

    send(res, 404, { error: 'not found' })
  })
}
