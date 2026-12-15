const test = require('node:test')
const assert = require('node:assert/strict')
const { monthlyPayment } = require('../src/payment')

test('30-year loan at 6 percent', () => {
  assert.equal(monthlyPayment(200000, 6, 30), 1199.1)
})

test('one-year loan at 12 percent', () => {
  assert.equal(monthlyPayment(5000, 12, 1), 444.24)
})

test('three-year car loan at 5 percent', () => {
  assert.equal(monthlyPayment(10000, 5, 3), 299.71)
})

test('interest-free loan', () => {
  assert.equal(monthlyPayment(15000, 0, 5), 250)
})
