const test = require('node:test')
const assert = require('node:assert/strict')
const { businessDaysBetween } = require('./src/dates')

test('short ranges', () => {
  assert.equal(businessDaysBetween('2026-03-02', '2026-03-02'), 0)
  assert.equal(businessDaysBetween('2026-03-02', '2026-03-04'), 2)
  assert.equal(businessDaysBetween('2026-03-04', '2026-03-07'), 3)
  assert.equal(businessDaysBetween('2026-03-08', '2026-03-09'), 0)
  assert.equal(businessDaysBetween('2026-03-08', '2026-03-10'), 1)
})

test('across months and years', () => {
  assert.equal(businessDaysBetween('2025-12-29', '2026-01-05'), 5)
  assert.equal(businessDaysBetween('2026-01-01', '2026-02-01'), 22)
  assert.equal(businessDaysBetween('2026-01-01', '2027-01-01'), 261)
  assert.equal(businessDaysBetween('2024-02-26', '2024-03-04'), 5)
})

test('invalid input', () => {
  assert.throws(() => businessDaysBetween('2026-03-09', '2026-03-02'), RangeError)
  assert.throws(() => businessDaysBetween('2026-3-2', '2026-03-09'), TypeError)
  assert.throws(() => businessDaysBetween('2026-03-02', '2026-02-30'), TypeError)
})
