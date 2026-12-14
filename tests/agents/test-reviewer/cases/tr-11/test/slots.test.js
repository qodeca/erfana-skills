const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { parseTime, overlaps, mergeSlots, freeSlots } = require('../src/slots.js')

describe('parseTime', () => {
  test('converts HH:MM to minutes after midnight', () => {
    assert.equal(parseTime('00:00'), 0)
    assert.equal(parseTime('9:30'), 570)
    assert.equal(parseTime(' 23:59 '), 1439)
  })

  test('rejects malformed input', () => {
    assert.throws(() => parseTime('abc'), /invalid time/)
    assert.throws(() => parseTime('12:5'), /invalid time/)
    assert.throws(() => parseTime('10:60'), /invalid time/)
  })
})

describe('overlaps', () => {
  test('detects a partial overlap in either order', () => {
    const a = { start: '09:00', end: '10:30' }
    const b = { start: '10:00', end: '11:00' }
    assert.equal(overlaps(a, b), true)
    assert.equal(overlaps(b, a), true)
  })

  test('detects a slot inside another', () => {
    assert.equal(overlaps({ start: '09:00', end: '17:00' }, { start: '12:00', end: '13:00' }), true)
  })

  test('returns false for slots far apart', () => {
    assert.equal(overlaps({ start: '08:00', end: '09:00' }, { start: '14:00', end: '15:00' }), false)
    assert.equal(overlaps({ start: '14:00', end: '15:00' }, { start: '08:00', end: '09:00' }), false)
  })

  test('rejects a slot that ends before it starts', () => {
    assert.throws(() => overlaps({ start: '10:00', end: '09:00' }, { start: '08:00', end: '09:00' }), /ends before/)
    assert.throws(() => overlaps({ start: '10:00', end: '10:00' }, { start: '08:00', end: '09:00' }), /ends before/)
  })
})

describe('mergeSlots', () => {
  test('merges overlapping and adjacent slots and sorts them', () => {
    const merged = mergeSlots([
      { start: '13:00', end: '14:00' },
      { start: '9:05', end: '10:00' },
      { start: '10:00', end: '10:45' },
      { start: '9:30', end: '9:50' }
    ])
    assert.deepEqual(merged, [
      { start: '09:05', end: '10:45' },
      { start: '13:00', end: '14:00' }
    ])
  })

  test('returns an empty list for no slots', () => {
    assert.deepEqual(mergeSlots([]), [])
  })
})

describe('freeSlots', () => {
  test('finds the gaps in an 08:00-18:00 day', () => {
    const free = freeSlots([
      { start: '09:00', end: '10:00' },
      { start: '12:00', end: '13:30' }
    ])
    assert.deepEqual(free, [
      { start: '08:00', end: '09:00' },
      { start: '10:00', end: '12:00' },
      { start: '13:30', end: '18:00' }
    ])
  })

  test('drops gaps shorter than the minimum length', () => {
    const free = freeSlots([
      { start: '08:10', end: '11:00' },
      { start: '11:20', end: '17:50' }
    ])
    assert.deepEqual(free, [{ start: '11:00', end: '11:20' }])
  })

  test('honours custom day bounds and minimum length', () => {
    const free = freeSlots([{ start: '07:00', end: '12:30' }, { start: '15:00', end: '20:00' }], { dayStart: '10:00', dayEnd: '16:00', minLength: 60 })
    assert.deepEqual(free, [{ start: '12:30', end: '15:00' }])
  })

  test('returns nothing when the day is fully booked', () => {
    assert.deepEqual(freeSlots([{ start: '07:00', end: '19:00' }]), [])
  })

  test('ignores bookings after the day ends', () => {
    assert.deepEqual(freeSlots([{ start: '18:30', end: '19:00' }]), [{ start: '08:00', end: '18:00' }])
  })

  test('returns the whole day when nothing is booked', () => {
    assert.deepEqual(freeSlots([]), [{ start: '08:00', end: '18:00' }])
  })
})
