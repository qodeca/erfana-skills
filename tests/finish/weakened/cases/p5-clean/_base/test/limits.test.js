'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { clampReading, MAX_WH } = require('../src/units')

test('negative readings become 0', () => {
  assert.equal(clampReading(-5), 0)
})

test('readings are capped', () => {
  assert.equal(clampReading(MAX_WH + 10), MAX_WH)
})
