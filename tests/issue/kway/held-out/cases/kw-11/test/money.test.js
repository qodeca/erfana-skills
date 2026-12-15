const test = require('node:test')
const assert = require('node:assert/strict')
const { formatCents, sumCents } = require('../src/money')

test('formatCents', () => {
  assert.equal(formatCents(1234), '12.34')
  assert.equal(formatCents(-5), '-0.05')
  assert.throws(() => formatCents(1.5), TypeError)
})

test('sumCents', () => {
  assert.equal(sumCents([1, 2, 3]), 6)
})
