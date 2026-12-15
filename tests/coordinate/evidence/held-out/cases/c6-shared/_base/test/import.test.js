'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { parseAmount } = require('../src/csvimport')
const { toCents } = require('../src/rounding')

test('a dot amount parses', () => {
  assert.equal(parseAmount('12.50'), 12.5)
})

test('amounts become whole cents', () => {
  assert.equal(toCents(12.5), 1250)
})

test('a half cent rounds up', () => {
  assert.equal(toCents(0.125), 13)
})
