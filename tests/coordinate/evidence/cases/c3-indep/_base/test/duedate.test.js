'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { dueDate } = require('../src/duedate')

test('due 14 days after issue', () => {
  assert.equal(dueDate('2026-12-01', 14), '2026-12-15')
})

test('due dates cross the year', () => {
  assert.equal(dueDate('2026-12-30', 7), '2027-01-06')
})
