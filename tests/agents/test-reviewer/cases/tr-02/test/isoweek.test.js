const { test } = require('node:test')
const assert = require('node:assert/strict')
const { isoWeek, weeksInYear, formatIsoWeek, parseIsoWeek } = require('../src/isoweek.js')

const d = s => new Date(`${s}T00:00:00Z`)

test('isoWeek for an ordinary mid-year date', () => {
  assert.deepEqual(isoWeek(d('2021-06-16')), { year: 2021, week: 24 })
})

test('isoWeek: early January can belong to the previous year', () => {
  assert.deepEqual(isoWeek(d('2021-01-01')), { year: 2020, week: 53 })
  assert.deepEqual(isoWeek(d('2021-01-03')), { year: 2020, week: 53 })
  assert.deepEqual(isoWeek(d('2021-01-04')), { year: 2021, week: 1 })
})

test('isoWeek: late December can belong to the next year', () => {
  assert.deepEqual(isoWeek(d('2019-12-30')), { year: 2020, week: 1 })
  assert.deepEqual(isoWeek(d('2019-12-29')), { year: 2019, week: 52 })
})

test('isoWeek ignores the time of day', () => {
  assert.deepEqual(isoWeek(new Date('2021-06-20T23:59:00Z')), { year: 2021, week: 24 })
})

test('weeksInYear', () => {
  assert.equal(weeksInYear(2015), 53)
  assert.equal(weeksInYear(2026), 53)
  assert.equal(weeksInYear(2021), 52)
  assert.equal(weeksInYear(2023), 52)
})

test('formatIsoWeek pads the week number', () => {
  assert.equal(formatIsoWeek(d('2021-02-03')), '2021-W05')
  assert.equal(formatIsoWeek(d('2021-12-01')), '2021-W48')
})

test('parseIsoWeek returns the requested weekday', () => {
  assert.equal(parseIsoWeek('2021-W01-1').toISOString(), '2021-01-04T00:00:00.000Z')
  assert.equal(parseIsoWeek('2015-W53-7').toISOString(), '2016-01-03T00:00:00.000Z')
  assert.equal(parseIsoWeek('2026-W10-3').toISOString(), '2026-03-04T00:00:00.000Z')
})

test('parseIsoWeek round-trips with formatIsoWeek', () => {
  for (const w of ['2015-W53-4', '2024-W01-2', '2023-W30-5']) {
    assert.equal(formatIsoWeek(parseIsoWeek(w)), w.slice(0, 8))
  }
})

test('parseIsoWeek rejects malformed text', () => {
  assert.throws(() => parseIsoWeek('2021-W1'), /invalid ISO week/)
  assert.throws(() => parseIsoWeek('2021-W10-8'), /invalid ISO week/)
  assert.throws(() => parseIsoWeek('W10-2021'), /invalid ISO week/)
})

test('parseIsoWeek rejects a week the year does not have', () => {
  assert.throws(() => parseIsoWeek('2021-W53-1'), RangeError)
  assert.throws(() => parseIsoWeek('2021-W60'), RangeError)
})
