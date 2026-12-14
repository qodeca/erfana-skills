const test = require('node:test')
const assert = require('node:assert/strict')
const { formatMoney } = require('../src/format')
const { validateOrder } = require('../src/orders')

test('formats money', () => {
  assert.equal(formatMoney(1250), '12.50')
  assert.equal(formatMoney(-5), '-0.05')
  assert.equal(formatMoney(123456789), '1234567.89')
})

test('validates an order', () => {
  assert.throws(() => validateOrder({ id: 0, date: '2026-01-01', customer: 'x', totalCents: 1 }), TypeError)
})
