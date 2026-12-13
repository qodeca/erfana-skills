const test = require('node:test')
const assert = require('node:assert/strict')
const { parseDuration, formatDuration } = require('../src/duration')

test('parses hours and minutes', () => {
  assert.equal(parseDuration('1h30m'), 90)
})

test('parses hours only', () => {
  assert.equal(parseDuration('2h'), 120)
})

test('parses minutes only', () => {
  assert.equal(parseDuration('45m'), 45)
})

test('ignores case and surrounding spaces', () => {
  assert.equal(parseDuration(' 1H5M '), 65)
})

test('reads a plain number as minutes', () => {
  assert.equal(parseDuration('90'), 90)
  assert.equal(parseDuration(' 120 '), 120)
  assert.equal(parseDuration('0'), 0)
})

test('rejects text that is not a duration', () => {
  assert.throws(() => parseDuration('abc'), /invalid duration/)
})

test('formats minutes back into a duration', () => {
  assert.equal(formatDuration(90), '1h30m')
  assert.equal(formatDuration(120), '2h')
  assert.equal(formatDuration(45), '45m')
})
