'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { scaleAmount } = require('../src/scale')

test('an amount stays the same', () => {
  assert.equal(scaleAmount(2), 2)
})
