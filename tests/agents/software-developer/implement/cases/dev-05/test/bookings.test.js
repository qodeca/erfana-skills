'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { canBook } = require('../src/bookings')

test('cannot double-book', () => {
  assert.equal(canBook([{ start: 540, end: 600 }], { start: 570, end: 630 }), false)
  assert.equal(canBook([{ start: 540, end: 600 }], { start: 600, end: 660 }), true)
})
