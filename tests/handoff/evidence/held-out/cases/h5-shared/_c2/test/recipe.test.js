'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { scaleAmount } = require('../src/scale')
const { showAmount } = require('../src/units')

test('doubling servings doubles the amount', () => {
  assert.equal(scaleAmount(150, 2, 4), 300)
})

test('a pinch is not scaled', () => {
  assert.equal(scaleAmount('pinch', 2, 4), 'pinch')
})

test('a fraction scales too', () => {
  assert.equal(scaleAmount('1/2', 2, 4), 1)
})

test('long amounts show two significant digits', () => {
  assert.equal(showAmount(133.3333, 'g'), '130 g')
})
