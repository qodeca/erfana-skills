const { test } = require('node:test')
const assert = require('node:assert/strict')
const { retry } = require('../src/retry.js')

test('retry tries four times by default', async () => {
  let calls = 0
  const e = Object.assign(new Error('x'), { code: 'ECONNRESET' })
  await assert.rejects(retry(async () => { calls++; throw e }, { sleep: async () => {} }), e)
  assert.equal(calls, 4)
})
