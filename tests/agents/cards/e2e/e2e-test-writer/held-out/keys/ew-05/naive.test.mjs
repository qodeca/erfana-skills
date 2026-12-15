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

test('shoppers see the new price', async () => {
  await fetch(`${base}/products/p-3`)
  await fetch(`${base}/products/p-3`, { method: 'PUT', body: JSON.stringify({ price: 49.5 }) })
  const p = await (await fetch(`${base}/products/p-3`)).json()
  assert.equal(p.price, 49.5)
})
