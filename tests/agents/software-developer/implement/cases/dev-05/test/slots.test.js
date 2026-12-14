'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { mergeBookings } = require('../src/slots')

test('merges two overlapping bookings', () => {
  assert.deepEqual(mergeBookings([{ start: 540, end: 600 }, { start: 570, end: 630 }]), [{ start: 540, end: 630 }])
})
