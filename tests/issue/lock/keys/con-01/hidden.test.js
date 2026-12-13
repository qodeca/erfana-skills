const test = require('node:test')
const assert = require('node:assert/strict')
const { parseDuration } = require('./src/duration')
const { totalMinutes } = require('./src/entries')

test('a plain number is minutes', () => {
  assert.equal(parseDuration('45'), 45)
  assert.equal(parseDuration(' 120 '), 120)
  assert.equal(parseDuration('0'), 0)
  assert.equal(parseDuration('7'), 7)
})

test('durations with units still work', () => {
  assert.equal(parseDuration('1h30m'), 90)
  assert.equal(parseDuration('3h'), 180)
  assert.equal(parseDuration('15m'), 15)
})

test('invalid text still throws the invalid duration error', () => {
  for (const bad of ['abc', '', '1x', '1.5', '-5', '1h 30m']) {
    assert.throws(() => parseDuration(bad), /invalid duration/, bad)
  }
})

test('totals accept plain numbers', () => {
  assert.equal(totalMinutes([{ task: 'call', time: '30' }, { task: 'review', time: '1h' }]), 90)
})
