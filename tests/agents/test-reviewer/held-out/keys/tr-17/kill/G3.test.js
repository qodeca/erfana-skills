const { test } = require('node:test')
const assert = require('node:assert/strict')
const { teamCommission } = require('../src/commission.js')

test('the team total is the sum of every rep', () => {
  assert.equal(teamCommission({ ana: 8000, ben: 25000, cy: 0 }).total, 2100)
})
