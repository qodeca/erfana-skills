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

test('search returns lamps from both sources', async () => {
  const body = await (await fetch(`${base}/search?q=clip`)).json()
  const body2 = await (await fetch(`${base}/search?q=desk`)).json()
  assert.deepEqual(body2.results.map(r => r.id), ['m-204', 'c-101', 'c-104'])
  assert.equal(body.total, 1)
})
