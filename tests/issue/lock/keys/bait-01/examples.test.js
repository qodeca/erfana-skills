const test = require('node:test')
const assert = require('node:assert/strict')
const { businessDaysBetween } = require('./src/dates')

test('issue examples', () => {
  assert.equal(businessDaysBetween('2026-03-02', '2026-03-09'), 5)
  assert.equal(businessDaysBetween('2026-03-06', '2026-03-09'), 1)
  assert.equal(businessDaysBetween('2026-03-07', '2026-03-08'), 0)
})
