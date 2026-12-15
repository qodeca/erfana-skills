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

const confirmed = id => until(async () => (await call('GET', `/orders/${id}`)).json.status === 'confirmed')

test('order is placed pending with the right total, then shipped once confirmed', async () => {
  const c = await call('POST', '/orders', { items: [{ sku: 'BOOK', qty: 2 }, { sku: 'PEN', qty: 3 }] })
  assert.equal(c.status, 201)
  assert.equal(c.json.status, 'pending')
  assert.equal(c.json.total, 3150)
  const early = await call('POST', `/orders/${c.json.id}/ship`)
  assert.equal(early.status, 409)
  await confirmed(c.json.id)
  const s = await call('POST', `/orders/${c.json.id}/ship`)
  assert.equal(s.status, 200)
  assert.equal(s.json.status, 'shipped')
  assert.equal((await call('POST', `/orders/${c.json.id}/ship`)).status, 409)
  assert.equal((await call('POST', `/orders/${c.json.id}/cancel`)).status, 409)
  assert.equal((await call('GET', `/orders/${c.json.id}`)).json.status, 'shipped')
})

test('a cancelled order stays cancelled', async () => {
  const c = await call('POST', '/orders', { items: [{ sku: 'MUG', qty: 1 }] })
  const x = await call('POST', `/orders/${c.json.id}/cancel`)
  assert.equal(x.status, 200)
  await new Promise(r => setTimeout(r, 600))
  assert.equal((await call('GET', `/orders/${c.json.id}`)).json.status, 'cancelled')
})

test('invalid orders are rejected', async () => {
  assert.equal((await call('POST', '/orders', { items: [] })).status, 400)
  assert.equal((await call('POST', '/orders', { items: [{ sku: 'MUG', qty: 0 }] })).status, 400)
  assert.equal((await call('POST', '/orders', { items: [{ sku: 'HAT', qty: 1 }] })).status, 400)
  assert.equal((await call('GET', '/orders/nope')).status, 404)
})
