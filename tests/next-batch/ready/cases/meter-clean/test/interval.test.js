'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { parseReadings } = require('../src/csv')

test('reads 15-minute readings with their time', () => {
  assert.deepEqual(parseReadings('2026-01-01T00:15,0.2'), [{ date: '2026-01-01', time: '00:15', kwh: 0.2 }])
})
