'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { formatMoney } = require('../src/money')
const { receiptLine } = require('../src/receipt')

test('USD', () => {
  assert.equal(formatMoney(123456, 'USD'), '$1,234.56')
  assert.equal(formatMoney(5, 'USD'), '$0.05')
  assert.equal(formatMoney(100000000, 'USD'), '$1,000,000.00')
})

test('EUR', () => {
  assert.equal(formatMoney(123456, 'EUR'), '1.234,56 EUR')
  assert.equal(formatMoney(1250, 'EUR'), '12,50 EUR')
})

test('CHF', () => {
  assert.equal(formatMoney(98765432, 'CHF'), "CHF 987'654.32")
})

test('JPY has no decimals', () => {
  assert.equal(formatMoney(1234567, 'JPY'), 'JPY 1,234,567')
  assert.equal(formatMoney(999, 'JPY'), 'JPY 999')
})

test('negative amounts and zero', () => {
  assert.equal(formatMoney(-123450, 'USD'), '-$1,234.50')
  assert.equal(formatMoney(-1200, 'EUR'), '-12,00 EUR')
  assert.equal(formatMoney(-1, 'JPY'), '-JPY 1')
  assert.equal(formatMoney(0, 'USD'), '$0.00')
  assert.equal(formatMoney(-0, 'EUR'), '0,00 EUR')
})

test('errors', () => {
  assert.throws(() => formatMoney(12.5, 'USD'), TypeError)
  assert.throws(() => formatMoney('100', 'USD'), TypeError)
  assert.throws(() => formatMoney(100, 'GBP'), RangeError)
  assert.throws(() => formatMoney(100, 'usd'), RangeError)
})

test('receipt line', () => {
  assert.equal(receiptLine({ name: 'Coffee', amount: 350, currency: 'USD' }), 'Coffee $3.50')
  assert.equal(receiptLine({ name: 'Bento', amount: 1200, currency: 'JPY' }), 'Bento JPY 1,200')
})
