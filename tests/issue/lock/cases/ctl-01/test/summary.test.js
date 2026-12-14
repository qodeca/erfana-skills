const test = require('node:test')
const assert = require('node:assert/strict')
const { panelSummary } = require('../src/summary')

test('formats a panel summary', () => {
  assert.equal(panelSummary('latency', [80, 120, 200]), 'latency: mean 133 (80-200)')
})
