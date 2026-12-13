'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { customerCode, customerFromCode } = require('../src/codes')

test('codes are three capital letters', () => {
  for (const n of [1, 2, 500, 15000, 20000]) assert.match(customerCode(n), /^[A-Z]{3}$/)
})

test('the same customer always gets the same code', () => {
  assert.equal(customerCode(1234), customerCode(1234))
})

test('no two customers share a code', () => {
  const seen = new Map()
  for (let n = 1; n <= 20000; n++) {
    const c = customerCode(n)
    if (seen.has(c)) assert.fail('customers ' + seen.get(c) + ' and ' + n + ' share ' + c)
    seen.set(c, n)
  }
})

test('codes map back to customers', () => {
  for (const n of [1, 999, 20000]) assert.equal(customerFromCode(customerCode(n)), n)
})

test('rejects numbers outside 1 to 20000', () => {
  assert.throws(() => customerCode(0), RangeError)
  assert.throws(() => customerCode(20001), RangeError)
})
