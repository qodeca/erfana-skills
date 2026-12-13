const { test } = require('node:test')
const assert = require('node:assert/strict')
const { backoffDelay } = require('../src/retry.js')

test('jitter spreads the delay evenly around the capped value', () => {
  assert.equal(backoffDelay(3, { jitter: 0.5, random: () => 0 }), 200)
  assert.equal(backoffDelay(3, { jitter: 0.5, random: () => 0.75 }), 500)
})
