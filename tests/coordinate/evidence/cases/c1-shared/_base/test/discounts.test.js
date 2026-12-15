'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { applyCode } = require('../src/discounts')

test('SAVE10 takes 10% off', () => {
  assert.equal(applyCode(20, 'SAVE10'), 18)
})

test('unknown codes change nothing', () => {
  assert.equal(applyCode(20, 'NOPE'), 20)
})
