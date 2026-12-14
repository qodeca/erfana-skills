const test = require('node:test')
const assert = require('node:assert/strict')
const { toMinutes, fromMinutes } = require('../src/calendar')

test('toMinutes', () => {
  assert.equal(toMinutes('09:30'), 570)
  assert.equal(toMinutes('00:00'), 0)
  assert.throws(() => toMinutes('24:00'), RangeError)
})

test('fromMinutes', () => {
  assert.equal(fromMinutes(570), '09:30')
  assert.equal(fromMinutes(1439), '23:59')
  assert.throws(() => fromMinutes(1440), RangeError)
})
