'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { Inventory } = require('../src/inventory')

function stocked() {
  const inv = new Inventory()
  inv.add('A', 5)
  inv.add('B', 1)
  return inv
}

test('reserve lowers available but not on hand', () => {
  const inv = stocked()
  inv.reserve('A', 3, 'o1')
  assert.equal(inv.available('A'), 2)
  assert.equal(inv.onHand('A'), 5)
})

test('the last unit cannot be reserved twice', () => {
  const inv = stocked()
  inv.reserve('B', 1, 'o1')
  assert.throws(() => inv.reserve('B', 1, 'o2'), err => err.message === 'Insufficient stock for B')
  assert.equal(inv.available('B'), 0)
})

test('a failed reservation changes nothing', () => {
  const inv = stocked()
  assert.throws(() => inv.reserve('A', 6, 'o1'), /Insufficient stock for A/)
  assert.equal(inv.available('A'), 5)
  inv.reserve('A', 5, 'o1')
  assert.equal(inv.available('A'), 0)
})

test('one reservation per order', () => {
  const inv = stocked()
  inv.reserve('A', 1, 'o1')
  assert.throws(() => inv.reserve('B', 1, 'o1'), err => err.message === 'Order o1 already has a reservation')
  assert.equal(inv.available('B'), 1)
})

test('release returns units', () => {
  const inv = stocked()
  inv.reserve('A', 2, 'o1')
  inv.release('o1')
  assert.equal(inv.available('A'), 5)
  assert.equal(inv.onHand('A'), 5)
  assert.throws(() => inv.release('o1'), err => err.message === 'Unknown order o1')
})

test('commit removes units from on hand', () => {
  const inv = stocked()
  inv.reserve('A', 2, 'o1')
  inv.commit('o1')
  assert.equal(inv.onHand('A'), 3)
  assert.equal(inv.available('A'), 3)
  assert.throws(() => inv.commit('o1'), err => err.message === 'Unknown order o1')
  inv.reserve('A', 1, 'o1')
  assert.equal(inv.available('A'), 2)
})

test('unknown order', () => {
  assert.throws(() => stocked().commit('nope'), err => err.message === 'Unknown order nope')
})

test('quantities must be positive integers', () => {
  const inv = stocked()
  for (const bad of [0, -1, 1.5]) {
    assert.throws(() => inv.reserve('A', bad, 'x' + bad), RangeError)
    assert.throws(() => inv.add('A', bad), RangeError)
  }
  assert.equal(inv.onHand('A'), 5)
  assert.equal(inv.available('A'), 5)
})

test('reservations on several SKUs', () => {
  const inv = stocked()
  inv.reserve('A', 2, 'o1')
  inv.reserve('A', 2, 'o2')
  inv.reserve('B', 1, 'o3')
  assert.equal(inv.available('A'), 1)
  inv.release('o1')
  assert.equal(inv.available('A'), 3)
  assert.equal(inv.available('B'), 0)
})
