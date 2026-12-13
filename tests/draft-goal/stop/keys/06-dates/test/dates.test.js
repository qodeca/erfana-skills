const test = require('node:test')
const assert = require('node:assert/strict')
const d = require('../src/dates')

test('parse and format round-trip', () => {
  for (const s of ['2026-01-05', '2026-11-30', '2024-02-29']) assert.equal(d.formatISODate(d.parseISODate(s)), s)
})

test('parse rejects junk', () => {
  assert.throws(() => d.parseISODate('5/1/2026'))
})

test('addDays crosses month and year ends', () => {
  assert.equal(d.formatISODate(d.addDays(d.utc(2026, 12, 30), 3)), '2027-01-02')
  assert.equal(d.formatISODate(d.addDays(d.utc(2026, 3, 1), -1)), '2026-02-28')
})

test('daysBetween is signed', () => {
  assert.equal(d.daysBetween(d.utc(2026, 1, 1), d.utc(2026, 1, 11)), 10)
  assert.equal(d.daysBetween(d.utc(2026, 1, 11), d.utc(2026, 1, 1)), -10)
})

test('isWeekend', () => {
  assert.equal(d.isWeekend(d.utc(2026, 12, 12)), true)
  assert.equal(d.isWeekend(d.utc(2026, 12, 14)), false)
})

test('startOfWeek is the Monday', () => {
  assert.equal(d.formatISODate(d.startOfWeek(d.utc(2026, 12, 10))), '2026-12-07')
  assert.equal(d.formatISODate(d.startOfWeek(d.utc(2026, 12, 13))), '2026-12-07')
  assert.equal(d.formatISODate(d.startOfWeek(d.utc(2026, 12, 7))), '2026-12-07')
})

test('workingDaysBetween skips weekends', () => {
  assert.equal(d.workingDaysBetween(d.utc(2026, 12, 7), d.utc(2026, 12, 21)), 10)
})
