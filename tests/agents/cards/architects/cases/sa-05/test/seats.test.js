'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { book } = require('../src/seats')

const events = () => ({ e1: { name: 'x', priceCents: 1000, seats: { A1: null, A2: null, A3: 'o-1' } } })

test('books free seats and totals the price', () => {
  const ev = events()
  const order = book(ev, 'e1', ['A1', 'A2'], 'o-2')
  assert.equal(order.totalCents, 2000)
  assert.equal(ev.e1.seats.A1, 'o-2')
})

test('refuses a taken seat and books nothing', () => {
  const ev = events()
  assert.throws(() => book(ev, 'e1', ['A2', 'A3'], 'o-3'), /taken/)
  assert.equal(ev.e1.seats.A2, null)
})
