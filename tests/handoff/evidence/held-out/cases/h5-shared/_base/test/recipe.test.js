'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { scaleAmount } = require('../src/scale')
const { showAmount } = require('../src/units')

test('an amount stays the same', () => {
  assert.equal(scaleAmount(2), 2)
})

test('an amount shows with its unit', () => {
  assert.equal(showAmount(2, 'g'), '2 g')
})
