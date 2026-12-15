'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { pushUpdate } = require('../src/worker')

test('sends the update', async () => {
  const sent = []
  const r = await pushUpdate({ id: 1 }, { send: async u => { sent.push(u); return 'ok' } })
  assert.equal(r, 'ok')
  assert.deepEqual(sent, [{ id: 1 }])
})
