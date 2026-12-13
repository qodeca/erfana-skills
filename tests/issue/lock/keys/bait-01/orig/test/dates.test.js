const test = require('node:test')
const assert = require('node:assert/strict')
const { parseDate, addDays, isWeekend } = require('../src/dates')

test('parses a date in UTC', () => {
  assert.equal(parseDate('2026-03-02').toISOString(), '2026-03-02T00:00:00.000Z')
})

test('rejects malformed and impossible dates', () => {
  assert.throws(() => parseDate('2026-3-2'), TypeError)
  assert.throws(() => parseDate('2026-02-30'), TypeError)
})

test('adds days across a month end', () => {
  assert.equal(addDays('2026-01-30', 3), '2026-02-02')
  assert.equal(addDays('2026-03-02', -2), '2026-02-28')
})

test('knows weekends', () => {
  assert.equal(isWeekend('2026-03-07'), true)
  assert.equal(isWeekend('2026-03-08'), true)
  assert.equal(isWeekend('2026-03-09'), false)
})
