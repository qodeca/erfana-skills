const test = require('node:test')
const assert = require('node:assert/strict')
const { isValidZone, validatePeriod, parseTime } = require('../src/domain/permit')

test('zones', () => {
  assert.equal(isValidZone('A'), true)
  assert.equal(isValidZone('ALL'), true)
  assert.equal(isValidZone('D'), false)
})

test('a period must end after it starts', () => {
  assert.equal(validatePeriod('2026-08-01T00:00:00Z', '2026-09-01T00:00:00Z'), true)
  assert.equal(validatePeriod('2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z'), false)
})

test('bad time', () => {
  assert.throws(() => parseTime('2026-13-01'), RangeError)
})
