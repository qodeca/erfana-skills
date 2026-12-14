const { test } = require('node:test')
const assert = require('node:assert/strict')
const { quarterlyBonus } = require('../src/commission.js')

test('a month exactly on target counts as a hit', () => {
  assert.equal(quarterlyBonus([10000, 15000, 13000], 10000), 760)
})
