const test = require('node:test')
const assert = require('node:assert/strict')
const { toCents, formatCents } = require('../src/money')

test('parses amounts', () => {
  assert.equal(toCents('12.34'), 1234)
  assert.equal(toCents('5'), 500)
  assert.equal(toCents('-0.5'), -50)
})

test('formats cents', () => {
  assert.equal(formatCents(1234), '12.34')
  assert.equal(formatCents(-5), '-0.05')
})
