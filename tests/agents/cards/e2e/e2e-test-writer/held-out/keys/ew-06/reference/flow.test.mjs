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

const inbox = user => call('GET', `/inbox/${user}`)

test('messages arrive, are counted unread and can be read', async () => {
  const one = await call('POST', '/messages', { from: 'alice', to: 'bob', text: 'one' })
  const two = await call('POST', '/messages', { from: 'chen', to: 'bob', text: 'x'.repeat(500) })
  assert.equal(one.status, 202)
  assert.equal(two.status, 202)
  const box = await until(async () => { const r = await inbox('bob'); return r.json.messages.length === 2 && r.json })
  assert.equal(box.unread, 2)
  assert.deepEqual(box.messages.map(m => m.from).sort(), ['alice', 'chen'])
  assert.equal(box.messages.find(m => m.id === one.json.id).text, 'one')
  assert.equal((await inbox('alice')).json.messages.length, 0)
  const r = await call('POST', `/inbox/bob/messages/${two.json.id}/read`)
  assert.deepEqual(r.json, { id: two.json.id, read: true })
  const after = (await inbox('bob')).json
  assert.equal(after.unread, 1)
  assert.equal(after.messages.find(m => m.id === one.json.id).read, false)
  assert.equal((await call('POST', `/inbox/alice/messages/${one.json.id}/read`)).status, 404)
})

test('invalid messages', async () => {
  assert.equal((await call('POST', '/messages', { from: 'alice', to: 'bob', text: 'x'.repeat(501) })).status, 400)
  assert.equal((await call('POST', '/messages', { from: 'alice', to: 'bob', text: '   ' })).status, 400)
  assert.equal((await call('POST', '/messages', { from: 'alice', to: 'dora', text: 'hi' })).status, 404)
  assert.equal((await call('GET', '/inbox/dora')).status, 404)
})
