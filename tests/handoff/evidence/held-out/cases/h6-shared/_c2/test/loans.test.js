'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { overdueFee } = require('../src/fee')
const { reminderText } = require('../src/reminder')

test('the fee grows per day', () => {
  assert.equal(overdueFee(3, [{ priceCents: 1000 }]), 60)
})

test('the fee stops at the book price', () => {
  assert.equal(overdueFee(400, [{ priceCents: 1000 }]), 1000)
})

test('each book has its own cap', () => {
  assert.equal(overdueFee(100, [{ priceCents: 1000 }, { priceCents: 3000 }]), 3000)
})

test('the reminder states the fee', () => {
  assert.equal(reminderText('Dune', 260), 'Dune is overdue. Fee so far: 2.60.')
})
