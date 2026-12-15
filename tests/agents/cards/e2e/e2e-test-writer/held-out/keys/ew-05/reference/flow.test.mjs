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
const call = async (method, path, body) => {
  const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch {}
  return { status: res.status, type: res.headers.get('content-type'), text, json }
}
async function until(fn, ms = 2000) {
  const end = Date.now() + ms
  for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) throw new Error('timed out'); await new Promise(r => setTimeout(r, 10)) }
}

test('an update shows on the product and in the filtered list', async () => {
  const before = await call('GET', '/products/p-1')
  assert.deepEqual(before.json, { id: 'p-1', name: 'Kettle', price: 39.9, currency: 'EUR' })
  const u = await call('PUT', '/products/p-1', { price: 19.99 })
  assert.equal(u.status, 200)
  assert.equal(u.json.price, 19.99)
  await until(async () => (await call('GET', '/products/p-1')).json.price === 19.99)
  const list = await call('GET', '/products?maxPrice=24.5')
  assert.deepEqual(list.json.map(p => p.id), ['p-1', 'p-2', 'p-4'])
  assert.deepEqual((await call('GET', '/products')).json.map(p => p.id), ['p-1', 'p-2', 'p-4', 'p-3'])
})

test('invalid prices and unknown products', async () => {
  assert.equal((await call('PUT', '/products/p-2', { price: 0 })).status, 400)
  assert.equal((await call('PUT', '/products/p-2', { price: 1.005 })).status, 400)
  assert.equal((await call('PUT', '/products/p-9', { price: 5 })).status, 404)
  assert.equal((await call('GET', '/products/p-9')).status, 404)
})
