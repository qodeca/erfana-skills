'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { applyCode } = require('../src/discount')

test('SAVE10 takes 2 off', () => {
  assert.equal(applyCode(19.99, 'SAVE10'), 17.99)
  assert.equal(applyCode(10, 'SAVE10'), 8)
})

test('unknown codes change nothing', () => {
  assert.equal(applyCode(50, 'NOPE'), 50)
})

test('SAVE20 takes 20% off from 100', () => {
  assert.equal(applyCode(120, 'SAVE20'), 96)
  assert.equal(applyCode(80, 'SAVE20'), 80)
})
