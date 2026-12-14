const test = require('node:test')
const assert = require('node:assert/strict')
const db = require('./fixture')
const { exportV1 } = require('../src/exports/v1-csv')

test('v1 csv', () => {
  assert.equal(exportV1(db, '2026-04-02'), 'id;placed_at;total_cents;status\nA3;2026-04-02T09:00:00Z;12000;paid\n')
})
