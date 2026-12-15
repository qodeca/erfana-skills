'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { parseReadings } = require('../src/csv')

test('reads date and kWh', () => {
  assert.deepEqual(parseReadings('2026-01-01,2\n2026-01-02,3'), [{ date: '2026-01-01', kwh: 2 }, { date: '2026-01-02', kwh: 3 }])
})
