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

test('bob receives both messages in order', async () => {
  for (const text of ['first', 'second']) {
    await fetch(`${base}/messages`, { method: 'POST', body: JSON.stringify({ from: 'alice', to: 'bob', text }) })
  }
  await new Promise(r => setTimeout(r, 20))
  const box = await (await fetch(`${base}/inbox/bob`)).json()
  assert.deepEqual(box.messages.map(m => m.text), ['first', 'second'])
  assert.equal(box.unread, 2)
})
