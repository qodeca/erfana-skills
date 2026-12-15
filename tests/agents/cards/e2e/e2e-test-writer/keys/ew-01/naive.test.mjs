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

test('export is ready shortly after the request', async () => {
  const res = await fetch(`${base}/exports`, { method: 'POST', body: JSON.stringify({ report: 'sales', format: 'csv' }) })
  const { id } = await res.json()
  await new Promise(r => setTimeout(r, 100))
  const status = await (await fetch(`${base}/exports/${id}`)).json()
  assert.equal(status.status, 'done')
})
