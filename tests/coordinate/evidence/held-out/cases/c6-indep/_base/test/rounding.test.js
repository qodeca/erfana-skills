'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { toCents } = require('../src/rounding')

test('amounts become whole cents', () => {
  assert.equal(toCents(12.5), 1250)
})

test('a half cent rounds up', () => {
  assert.equal(toCents(0.125), 13)
})
