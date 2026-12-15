'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { hours, overtime } = require('../src/shifts')

test('hours of a day shift', () => {
  assert.equal(hours({ start: '09:00', end: '17:30' }), 8.5)
})

test('overtime above 40 hours', () => {
  const day = { start: '08:00', end: '17:00' }
  assert.equal(overtime([day, day, day, day, day]), 5)
})
