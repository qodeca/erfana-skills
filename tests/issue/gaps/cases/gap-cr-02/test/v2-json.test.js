const test = require('node:test')
const assert = require('node:assert/strict')
const db = require('./fixture')
const { exportV2 } = require('../src/exports/v2-json')

test('v2 json', () => {
  const out = JSON.parse(exportV2(db, '2026-04-01'))
  assert.equal(out.count, 2)
  assert.equal(out.orders[1].status, 'refunded')
})
