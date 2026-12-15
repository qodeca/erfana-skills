'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { nextNumber } = require('../src/numbering')

test('numbers count up within a year', () => {
  assert.equal(nextNumber('2026/0041'), '2026/0042')
})
