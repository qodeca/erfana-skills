'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { formatKwh } = require('../src/units')

test('kWh with one decimal', () => {
  assert.equal(formatKwh(1530), '1.5 kWh')
})
