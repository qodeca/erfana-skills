'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { overdueFee } = require('../src/fee')

test('a day costs 20 cents', () => {
  assert.equal(overdueFee(1), 20)
})
