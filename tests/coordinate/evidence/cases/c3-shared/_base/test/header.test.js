'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { nextNumber } = require('../src/numbering')
const { dueDate } = require('../src/duedate')

test('numbers count up within a year', () => {
  assert.equal(nextNumber('2026/0041'), '2026/0042')
})

test('due 14 days after issue', () => {
  assert.equal(dueDate('2026-12-01', 14), '2026-12-15')
})

test('due dates cross the year', () => {
  assert.equal(dueDate('2026-12-30', 7), '2027-01-06')
})
