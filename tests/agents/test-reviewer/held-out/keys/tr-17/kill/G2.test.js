const { test } = require('node:test')
const assert = require('node:assert/strict')
const { commission } = require('../src/commission.js')

test('rejects a tier rate above 1', () => {
  assert.throws(() => commission(100, { tiers: [{ upTo: Infinity, rate: 5 }] }), /between 0 and 1/)
})
