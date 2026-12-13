'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { toCents, formatMoney, splitEvenly } = require('../lib/money')

test('toCents rounds to the nearest cent', () => {
  assert.strictEqual(toCents(12.345), 1235)
  assert.strictEqual(toCents(0.1 + 0.2), 30)
})

test('formatMoney groups thousands', () => {
  assert.strictEqual(formatMoney(123456789), 'EUR 1,234,567.89')
  assert.strictEqual(formatMoney(-5), '-EUR 0.05')
})

test('splitEvenly keeps the total', () => {
  const parts = splitEvenly(1000, 3)
  assert.deepStrictEqual(parts, [334, 333, 333])
  assert.strictEqual(parts.reduce((a, b) => a + b), 1000)
})
