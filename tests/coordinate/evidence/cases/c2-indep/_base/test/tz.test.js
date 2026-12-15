'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { toLocalHour } = require('../src/tz')

test('an hour moves by the offset', () => {
  assert.equal(toLocalHour(9, 1), 10)
})

test('an hour wraps past midnight', () => {
  assert.equal(toLocalHour(23, 2), 1)
})
