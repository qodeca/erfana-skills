import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Inventory } from '../src/inventory.js'

test('held stock counts against the low-stock threshold', () => {
  const inv = new Inventory()
  inv.restock('A', 8)
  inv.reserve('A', 4, { now: 0 })
  assert.deepEqual(inv.lowStock(), ['A'])
})
