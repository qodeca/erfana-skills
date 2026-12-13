import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lineTotal } from '../src/invoice.js'

test('a 100 percent discount gives a free line', () => {
  assert.deepEqual(lineTotal({ unitPrice: 40, quantity: 2, discountPct: 100 }), { net: 0, tax: 0, gross: 0 })
})
