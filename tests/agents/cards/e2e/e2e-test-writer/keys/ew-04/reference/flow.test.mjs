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

test('board is ordered by score with competition ranks', async () => {
  const r = await call('GET', '/leaderboard')
  assert.equal(r.status, 200)
  assert.equal(r.json.length, 5)
  assert.deepEqual(r.json.map(p => p.rank), [1, 1, 3, 4, 5])
  assert.deepEqual(r.json.slice(0, 2).map(p => p.name).sort(), ['ana', 'cleo'])
  assert.deepEqual(r.json.slice(2).map(p => [p.name, p.score]), [['ben', 90], ['dan', 75], ['eva', 40]])
  assert.equal((await call('GET', '/leaderboard?limit=2')).json.length, 2)
})

test('points add up, new players are created, limits enforced', async () => {
  const a = await call('POST', '/scores', { name: 'dan', points: 20 })
  assert.deepEqual(a.json, { name: 'dan', score: 95 })
  const p = await call('GET', '/players/dan')
  assert.deepEqual(p.json, { rank: 3, name: 'dan', score: 95 })
  const n = await call('POST', '/scores', { name: 'zoe', points: 1000 })
  assert.equal(n.status, 200)
  assert.equal(n.json.score, 1000)
  assert.equal((await call('GET', '/players/zoe')).json.rank, 1)
  assert.equal((await call('POST', '/scores', { name: 'zoe', points: 1001 })).status, 400)
  assert.equal((await call('POST', '/scores', { name: 'zoe', points: 0 })).status, 400)
  assert.equal((await call('GET', '/players/nobody')).status, 404)
})
