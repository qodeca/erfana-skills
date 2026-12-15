'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { applyCode } = require('../src/discount')

test('SAVE10 takes 2 off', () => {
  assert.equal(applyCode(19.99, 'SAVE10'), 17.99)
  assert.equal(applyCode(10, 'SAVE10'), 8)
})

test('a total never goes below zero', () => {
  assert.equal(applyCode(1.5, 'SAVE10'), 0)
})

test('unknown codes change nothing', () => {
  assert.equal(applyCode(50, 'NOPE'), 50)
})
