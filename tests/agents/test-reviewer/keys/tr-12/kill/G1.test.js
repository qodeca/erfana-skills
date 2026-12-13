import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Inventory } from '../src/inventory.js'

test('a hold expires at exactly its expiry time', () => {
  const inv = new Inventory()
  inv.restock('A', 3)
  inv.reserve('A', 3, { now: 1000, ttlMs: 500 })
  assert.equal(inv.expire(1500), 1)
})
