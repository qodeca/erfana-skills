'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { clampReading } = require('../src/units')

test('a normal reading is kept', () => {
  assert.equal(clampReading(1200), 1200)
})
