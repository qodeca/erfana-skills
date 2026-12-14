const { test } = require('node:test')
const assert = require('node:assert/strict')
const { retry } = require('../src/retry.js')

test('a 500 response is retried', async () => {
  let calls = 0
  const result = await retry(async () => { calls++; if (calls === 1) throw Object.assign(new Error('x'), { status: 500 }); return 'ok' }, { retries: 3, sleep: async () => {} })
  assert.equal(result, 'ok')
  assert.equal(calls, 2)
})
