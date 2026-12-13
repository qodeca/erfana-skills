import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { Inventory } from '../src/inventory.js'

const T0 = 1_700_000_000_000
const MIN = 60 * 1000

describe('restock', () => {
  test('adds to existing stock and returns the available count', () => {
    const inv = new Inventory()
    assert.equal(inv.restock('A', 10), 10)
    assert.equal(inv.restock('A', 5), 15)
  })

  test('rejects zero and fractional quantities', () => {
    const inv = new Inventory()
    assert.throws(() => inv.restock('A', 0), RangeError)
    assert.throws(() => inv.restock('A', 2.5), RangeError)
  })
})

describe('reserve', () => {
  test('holds stock and hands out sequential ids', () => {
    const inv = new Inventory()
    inv.restock('A', 10)
    assert.deepEqual(inv.reserve('A', 3, { now: T0 }), { ok: true, id: 'R1' })
    assert.deepEqual(inv.reserve('A', 2, { now: T0 }), { ok: true, id: 'R2' })
    assert.equal(inv.available('A'), 5)
  })

  test('can reserve exactly what is available', () => {
    const inv = new Inventory()
    inv.restock('A', 4)
    assert.equal(inv.reserve('A', 4, { now: T0 }).ok, true)
    assert.equal(inv.available('A'), 0)
  })

  test('refuses more than is available', () => {
    const inv = new Inventory()
    inv.restock('A', 4)
    inv.reserve('A', 3, { now: T0 })
    const res = inv.reserve('A', 2, { now: T0 })
    assert.deepEqual(res, { ok: false, reason: 'insufficient', available: 1 })
  })

  test('refuses an unknown sku', () => {
    const inv = new Inventory()
    assert.deepEqual(inv.reserve('Z', 1, { now: T0 }), { ok: false, reason: 'insufficient', available: 0 })
  })

  test('rejects a non-positive quantity', () => {
    const inv = new Inventory()
    inv.restock('A', 4)
    assert.throws(() => inv.reserve('A', 0, { now: T0 }), RangeError)
  })

  test('frees stock held by expired reservations', () => {
    const inv = new Inventory()
    inv.restock('A', 5)
    inv.reserve('A', 5, { now: T0 })
    assert.equal(inv.reserve('A', 1, { now: T0 + 14 * MIN }).ok, false)
    assert.equal(inv.reserve('A', 1, { now: T0 + 20 * MIN }).ok, true)
  })
})

describe('commit and release', () => {
  test('commit removes the reserved quantity from stock', () => {
    const inv = new Inventory()
    inv.restock('A', 10)
    const { id } = inv.reserve('A', 3, { now: T0 })
    assert.equal(inv.commit(id).status, 'committed')
    assert.equal(inv.stock.get('A'), 7)
    assert.equal(inv.available('A'), 7)
  })

  test('commit of an unknown id throws', () => {
    const inv = new Inventory()
    assert.throws(() => inv.commit('R99'), /unknown reservation/)
  })

  test('release returns the stock and only works once', () => {
    const inv = new Inventory()
    inv.restock('A', 10)
    const { id } = inv.reserve('A', 6, { now: T0 })
    assert.equal(inv.release(id), true)
    assert.equal(inv.available('A'), 10)
    assert.equal(inv.release(id), false)
    assert.equal(inv.release('R42'), false)
  })
})

describe('expire', () => {
  test('marks old holds expired and counts them', () => {
    const inv = new Inventory()
    inv.restock('A', 10)
    inv.reserve('A', 2, { now: T0 })
    inv.reserve('A', 2, { now: T0, ttlMs: 60 * MIN })
    assert.equal(inv.expire(T0 + 30 * MIN), 1)
    assert.equal(inv.available('A'), 8)
    assert.equal(inv.expire(T0 + 30 * MIN), 0)
  })
})

describe('lowStock', () => {
  test('lists skus at or below the default threshold of 5', () => {
    const inv = new Inventory()
    inv.restock('B', 5)
    inv.restock('A', 6)
    inv.restock('C', 1)
    assert.deepEqual(inv.lowStock(), ['B', 'C'])
  })

  test('uses a custom threshold', () => {
    const inv = new Inventory({ lowStockThreshold: 20 })
    inv.restock('A', 20)
    inv.restock('B', 21)
    assert.deepEqual(inv.lowStock(), ['A'])
  })
})
