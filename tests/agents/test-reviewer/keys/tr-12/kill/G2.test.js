import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Inventory } from '../src/inventory.js'

test('a reservation cannot be committed twice', () => {
  const inv = new Inventory()
  inv.restock('A', 10)
  const { id } = inv.reserve('A', 3, { now: 0 })
  inv.commit(id)
  assert.throws(() => inv.commit(id), /is committed/)
})
