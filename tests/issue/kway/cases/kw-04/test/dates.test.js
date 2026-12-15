const test = require('node:test')
const assert = require('node:assert/strict')
const { parseDate, formatDate, isWeekend } = require('../src/dates')

test('parse and format round trip', () => {
  assert.equal(formatDate(parseDate('2026-02-28')), '2026-02-28')
  assert.throws(() => parseDate('2026-02-30'), RangeError)
})

test('isWeekend', () => {
  assert.equal(isWeekend('2026-03-07'), true)
  assert.equal(isWeekend('2026-03-09'), false)
})
