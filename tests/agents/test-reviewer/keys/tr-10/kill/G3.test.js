import { test } from 'node:test'
import assert from 'node:assert/strict'
import { invoiceTotals } from '../src/invoice.js'

test('tax per class adds up lines of the same class', () => {
  const totals = invoiceTotals([
    { unitPrice: 100, quantity: 1 },
    { unitPrice: 50, quantity: 1 },
    { unitPrice: 10, quantity: 3, taxClass: 'reduced' }
  ])
  assert.deepEqual(totals.taxByClass, { standard: 34.5, reduced: 2.4 })
})
