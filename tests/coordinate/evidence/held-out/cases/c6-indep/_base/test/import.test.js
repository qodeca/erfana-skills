'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { parseAmount } = require('../src/csvimport')

test('a dot amount parses', () => {
  assert.equal(parseAmount('12.50'), 12.5)
})
