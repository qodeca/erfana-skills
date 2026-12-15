const test = require('node:test')
const assert = require('node:assert/strict')
const { parseTime, isValidPriority, validateSubject } = require('../src/domain/ticket')

test('priorities', () => {
  assert.equal(isValidPriority('urgent'), true)
  assert.equal(isValidPriority('low'), false)
})

test('subject length', () => {
  assert.equal(validateSubject('Hi'), false)
  assert.equal(validateSubject('Help please'), true)
})

test('time parsing', () => {
  assert.equal(parseTime('2026-06-10T06:00:00Z'), Date.UTC(2026, 5, 10, 6))
  assert.throws(() => parseTime('later'), RangeError)
})
