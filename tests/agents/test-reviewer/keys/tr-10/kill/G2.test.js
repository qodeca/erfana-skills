import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lineTotal } from '../src/invoice.js'

test('quantity defaults to one', () => {
  assert.deepEqual(lineTotal({ unitPrice: 10 }), { net: 10, tax: 2.3, gross: 12.3 })
})
