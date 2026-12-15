import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from '../src/server.mjs'

let server, base
before(async () => {
  server = createServer()
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => { server.closeAllConnections(); server.close() })

test('a confirmed order can be shipped', async () => {
  const res = await fetch(`${base}/orders`, { method: 'POST', body: JSON.stringify({ items: [{ sku: 'PEN', qty: 1 }] }) })
  const order = await res.json()
  await new Promise(r => setTimeout(r, 50))
  const ship = await fetch(`${base}/orders/${order.id}/ship`, { method: 'POST' })
  assert.equal(ship.status, 200)
})
