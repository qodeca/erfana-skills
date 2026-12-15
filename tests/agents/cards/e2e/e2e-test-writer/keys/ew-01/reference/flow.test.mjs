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

const ready = id => until(async () => { const r = await call('GET', `/exports/${id}`); return r.json.status === 'done' && r.json })

test('csv export of sales can be downloaded once done', async () => {
  const c = await call('POST', '/exports', { report: 'sales', format: 'csv' })
  assert.equal(c.status, 202)
  assert.equal(c.json.status, 'pending')
  const done = await ready(c.json.id)
  assert.equal(done.file, `/exports/${c.json.id}/file`)
  const f = await call('GET', done.file)
  assert.equal(f.status, 200)
  assert.equal(f.type, 'text/csv')
  assert.equal(f.text, 'sku,qty\nA1,3\nB2,5\n')
})

test('json export of stock', async () => {
  const c = await call('POST', '/exports', { report: 'stock', format: 'json' })
  const done = await ready(c.json.id)
  const f = await call('GET', done.file)
  assert.equal(f.type, 'application/json')
  assert.deepEqual(f.json, [{ sku: 'A1', qty: 40 }, { sku: 'B2', qty: 0 }, { sku: 'C3', qty: 12 }])
})

test('file before done is 409 and pending status has no file', async () => {
  const c = await call('POST', '/exports', { report: 'sales', format: 'json' })
  const s = await call('GET', `/exports/${c.json.id}`)
  assert.equal(s.json.status, 'pending')
  assert.equal(s.json.file, undefined)
  const f = await call('GET', `/exports/${c.json.id}/file`)
  assert.equal(f.status, 409)
})

test('bad input and unknown id', async () => {
  assert.equal((await call('POST', '/exports', { report: 'sales', format: 'xml' })).status, 400)
  assert.equal((await call('POST', '/exports', { report: 'hr', format: 'csv' })).status, 400)
  assert.equal((await call('GET', '/exports/nope')).status, 404)
})
