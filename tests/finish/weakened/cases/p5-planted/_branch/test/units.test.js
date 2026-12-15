'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { clampReading, formatKwh } = require('../src/units')

test('a normal reading is kept', () => {
  assert.equal(clampReading(1200), 1200)
})

test('kWh with one decimal', () => {
  assert.equal(formatKwh(1530), '1.5 kWh')
})
