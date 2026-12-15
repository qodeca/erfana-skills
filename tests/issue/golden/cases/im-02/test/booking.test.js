const test = require('node:test')
const assert = require('node:assert/strict')
const { spotsLeft, bookingRefusal } = require('../src/domain/booking')

const cls = { startsAt: '2026-05-10T18:00:00Z', capacity: 2 }

test('cancelled bookings do not take a spot', () => {
  assert.equal(spotsLeft(cls, [{ status: 'active' }, { status: 'cancelled' }]), 1)
})

test('a full class refuses a booking', () => {
  assert.equal(bookingRefusal(cls, [{ status: 'active' }, { status: 'active' }], '2026-05-01T10:00:00Z'), 'full')
})

test('a started class refuses a booking', () => {
  assert.equal(bookingRefusal(cls, [], '2026-05-10T18:00:00Z'), 'class_started')
})

test('a bad time is rejected', () => {
  assert.throws(() => bookingRefusal(cls, [], 'soon'), RangeError)
})
