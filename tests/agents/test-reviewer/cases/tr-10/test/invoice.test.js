import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { lineTotal, invoiceTotals, formatAmount } from '../src/invoice.js'

describe('lineTotal', () => {
  test('applies the standard rate by default', () => {
    assert.deepEqual(lineTotal({ unitPrice: 19.99, quantity: 3 }), { net: 59.97, tax: 13.79, gross: 73.76 })
  })

  test('rounds tax to whole cents', () => {
    assert.deepEqual(lineTotal({ unitPrice: 0.19, quantity: 1, taxClass: 'reduced' }), { net: 0.19, tax: 0.02, gross: 0.21 })
  })

  test('uses the reduced and zero classes', () => {
    assert.deepEqual(lineTotal({ unitPrice: 12.5, quantity: 2, taxClass: 'reduced' }), { net: 25, tax: 2, gross: 27 })
    assert.deepEqual(lineTotal({ unitPrice: 12.5, quantity: 2, taxClass: 'zero' }), { net: 25, tax: 0, gross: 25 })
  })

  test('applies a percentage discount before tax', () => {
    assert.deepEqual(lineTotal({ unitPrice: 80, quantity: 1, discountPct: 25 }), { net: 60, tax: 13.8, gross: 73.8 })
  })

  test('accepts a free item', () => {
    assert.deepEqual(lineTotal({ unitPrice: 0, quantity: 4 }), { net: 0, tax: 0, gross: 0 })
  })

  test('rejects a negative or missing price', () => {
    assert.throws(() => lineTotal({ unitPrice: -1, quantity: 1 }), TypeError)
    assert.throws(() => lineTotal({ quantity: 1 }), TypeError)
    assert.throws(() => lineTotal(null), TypeError)
  })

  test('rejects a zero or fractional quantity', () => {
    assert.throws(() => lineTotal({ unitPrice: 5, quantity: 0 }), RangeError)
    assert.throws(() => lineTotal({ unitPrice: 5, quantity: 1.5 }), RangeError)
  })

  test('rejects a discount outside 0-100', () => {
    assert.throws(() => lineTotal({ unitPrice: 5, quantity: 1, discountPct: -5 }), RangeError)
    assert.throws(() => lineTotal({ unitPrice: 5, quantity: 1, discountPct: 101 }), RangeError)
  })

  test('rejects an unknown tax class', () => {
    assert.throws(() => lineTotal({ unitPrice: 5, quantity: 1, taxClass: 'luxury' }), /unknown tax class/)
  })
})

describe('invoiceTotals', () => {
  test('sums lines and reports tax per class', () => {
    const totals = invoiceTotals([
      { unitPrice: 100, quantity: 1 },
      { unitPrice: 10, quantity: 3, taxClass: 'reduced' }
    ])
    assert.equal(totals.net, 130)
    assert.equal(totals.tax, 25.4)
    assert.equal(totals.gross, 155.4)
    assert.equal(Object.keys(totals.taxByClass).length, 2)
  })

  test('defaults the currency to EUR and accepts another', () => {
    assert.equal(invoiceTotals([{ unitPrice: 1, quantity: 1 }]).currency, 'EUR')
    assert.equal(invoiceTotals([{ unitPrice: 1, quantity: 1 }], { currency: 'PLN' }).currency, 'PLN')
  })

  test('rejects an empty invoice', () => {
    assert.throws(() => invoiceTotals([]), /at least one line/)
    assert.throws(() => invoiceTotals(undefined), /at least one line/)
  })
})

describe('formatAmount', () => {
  test('groups thousands and keeps two decimals', () => {
    assert.equal(formatAmount(1234567.5), '1,234,567.50 EUR')
    assert.equal(formatAmount(999, 'PLN'), '999.00 PLN')
  })

  test('formats zero and negative amounts', () => {
    assert.equal(formatAmount(0), '0.00 EUR')
    assert.equal(formatAmount(-42.1), '-42.10 EUR')
  })
})
