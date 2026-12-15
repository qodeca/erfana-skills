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

test('top of the board', async () => {
  const board = await (await fetch(`${base}/leaderboard?limit=3`)).json()
  assert.deepEqual(board.map(p => p.name), ['ana', 'cleo', 'ben'])
})
