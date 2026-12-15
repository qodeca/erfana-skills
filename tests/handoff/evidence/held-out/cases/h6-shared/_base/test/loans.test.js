'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { overdueFee } = require('../src/fee')
const { reminderText } = require('../src/reminder')

test('a day costs 20 cents', () => {
  assert.equal(overdueFee(1), 20)
})

test('the reminder names the book', () => {
  assert.equal(reminderText('Dune'), 'Dune is overdue.')
})
