import test from 'node:test'
import assert from 'node:assert/strict'
import { parseTime, parseInterval, weekRanges, isOpen, nextChange, format } from '../src/hours.js'

const D = 1440

test('parseTime', () => {
  assert.equal(parseTime('00:00'), 0)
  assert.equal(parseTime('09:30'), 570)
  assert.equal(parseTime('23:59'), 1439)
  assert.throws(() => parseTime('24:30'))
  assert.throws(() => parseTime('12:60'))
  assert.throws(() => parseTime('9:30'))
})

test('parseInterval', () => {
  assert.deepEqual(parseInterval('09:00-17:00'), { open: 540, close: 1020, overnight: false })
  assert.deepEqual(parseInterval('18:00 - 24:00'), { open: 1080, close: 1440, overnight: false })
  assert.deepEqual(parseInterval('22:00-02:00'), { open: 1320, close: 120, overnight: true })
  assert.throws(() => parseInterval('09:00-09:00'), /empty/)
  assert.throws(() => parseInterval('09:00'), /bad interval/)
})

test('weekRanges is sorted and extends overnight ranges', () => {
  assert.deepEqual(weekRanges({ 1: ['14:00-18:00', '09:00-12:00'], 2: ['22:00-02:00'] }), [
    { start: D + 540, end: D + 720 },
    { start: D + 840, end: D + 1080 },
    { start: 2 * D + 1320, end: 3 * D + 120 },
  ])
})

const schedule = { 1: ['09:00-17:00'], 5: ['09:00-17:00', '20:00-23:00'], 6: ['22:00-02:00'] }

test('isOpen', () => {
  assert.equal(isOpen(schedule, { day: 1, minutes: 540 }), true)
  assert.equal(isOpen(schedule, { day: 1, minutes: 539 }), false)
  assert.equal(isOpen(schedule, { day: 1, minutes: 1019 }), true)
  assert.equal(isOpen(schedule, { day: 1, minutes: 1020 }), false)
  assert.equal(isOpen(schedule, { day: 6, minutes: 1400 }), true)
  assert.equal(isOpen(schedule, { day: 0, minutes: 60 }), true)
  assert.equal(isOpen(schedule, { day: 0, minutes: 120 }), false)
  assert.equal(isOpen(schedule, { day: 2, minutes: 600 }), false)
  assert.equal(isOpen({ 0: ['09:00-10:00'] }, { day: 6, minutes: 570 }), false)
})

test('nextChange', () => {
  assert.equal(nextChange({}, { day: 1, minutes: 0 }), null)
  assert.deepEqual(nextChange(schedule, { day: 1, minutes: 600 }), { opens: false, inMinutes: 420 })
  assert.deepEqual(nextChange(schedule, { day: 1, minutes: 1100 }), { opens: true, inMinutes: 4 * D + 540 - 1100 })
  assert.deepEqual(nextChange(schedule, { day: 0, minutes: 60 }), { opens: false, inMinutes: 60 })
  assert.deepEqual(nextChange(schedule, { day: 0, minutes: 600 }), { opens: true, inMinutes: D + 540 - 600 })
  assert.deepEqual(nextChange({ 1: ['14:00-18:00', '09:00-12:00'] }, { day: 1, minutes: 0 }), { opens: true, inMinutes: 540 })
  assert.deepEqual(nextChange({ 1: ['09:00-12:00'] }, { day: 3, minutes: 0 }), { opens: true, inMinutes: 5 * D + 540 })
})

test('format', () => {
  assert.equal(format(45), '45 min')
  assert.equal(format(60), '1 h')
  assert.equal(format(90), '1 h 30 min')
  assert.equal(format(125), '2 h 5 min')
})
