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

const ids = r => r.json.results.map(x => x.id).sort()

test('case-insensitive partial match, all sources, product in both listed once as catalogue', async () => {
  const r = await call('GET', '/search?q=LAMP')
  assert.equal(r.status, 200)
  assert.equal(r.json.query, 'LAMP')
  assert.deepEqual(ids(r), ['c-101', 'c-102', 'c-103', 'c-105', 'c-106', 'm-201', 'm-202'])
  assert.equal(r.json.total, 7)
  const shade = r.json.results.filter(x => x.id === 'c-103')
  assert.equal(shade.length, 1)
  assert.equal(shade[0].source, 'catalogue')
  assert.equal(r.json.results.find(x => x.id === 'm-201').source, 'marketplace')
})

test('limit cuts the page but not the total', async () => {
  const r = await call('GET', '/search?q=lamp&limit=3')
  assert.equal(r.json.results.length, 3)
  assert.equal(r.json.total, 7)
})

test('validation', async () => {
  assert.equal((await call('GET', '/search')).status, 400)
  assert.equal((await call('GET', '/search?q=%20l%20')).status, 400)
  assert.equal((await call('GET', '/search?q=la&limit=51')).status, 400)
  assert.equal((await call('GET', '/search?q=la&limit=0')).status, 400)
  assert.equal((await call('GET', '/search?q=la&limit=50')).status, 200)
})
