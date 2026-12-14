'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { mergeBookings, freeSlots } = require('../src/slots')

test('touching bookings merge', () => {
  assert.deepEqual(mergeBookings([{ start: 600, end: 660 }, { start: 540, end: 600 }]), [{ start: 540, end: 660 }])
})

test('unsorted input with a contained booking', () => {
  assert.deepEqual(mergeBookings([{ start: 700, end: 720 }, { start: 540, end: 800 }, { start: 900, end: 960 }, { start: 950, end: 1000 }]),
    [{ start: 540, end: 800 }, { start: 900, end: 1000 }])
})

test('input is not changed', () => {
  const input = [{ start: 600, end: 660 }, { start: 540, end: 610 }]
  const copy = JSON.parse(JSON.stringify(input))
  const out = mergeBookings(input)
  assert.deepEqual(input, copy)
  assert.notEqual(out[0], input[1])
})

test('empty and invalid', () => {
  assert.deepEqual(mergeBookings([]), [])
  assert.throws(() => mergeBookings([{ start: 600, end: 600 }]), RangeError)
  assert.throws(() => mergeBookings([{ start: 610, end: 600 }]), RangeError)
})

test('free slots in a working day', () => {
  assert.deepEqual(freeSlots([{ start: 600, end: 660 }, { start: 720, end: 780 }, { start: 770, end: 840 }], 540, 1020),
    [{ start: 540, end: 600 }, { start: 660, end: 720 }, { start: 840, end: 1020 }])
})

test('bookings outside the day are clipped and no empty gaps', () => {
  assert.deepEqual(freeSlots([{ start: 480, end: 600 }, { start: 1000, end: 1100 }], 540, 1020), [{ start: 600, end: 1000 }])
  assert.deepEqual(freeSlots([{ start: 540, end: 1020 }], 540, 1020), [])
  assert.deepEqual(freeSlots([{ start: 100, end: 200 }], 540, 1020), [{ start: 540, end: 1020 }])
})

test('no bookings means the whole day is free', () => {
  assert.deepEqual(freeSlots([], 540, 1020), [{ start: 540, end: 1020 }])
})
