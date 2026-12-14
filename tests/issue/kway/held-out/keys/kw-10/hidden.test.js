const test = require('node:test')
const assert = require('node:assert/strict')
const { parseDuration, formatDuration } = require('./src/time')

test('units and components', () => {
  assert.equal(parseDuration('90s'), 90000)
  assert.equal(parseDuration('1d'), 86400000)
  assert.equal(parseDuration('250ms'), 250)
  assert.equal(parseDuration('5m'), 300000)
  assert.equal(parseDuration('1h2m3s4ms'), 3723004)
  assert.equal(parseDuration('1m5ms'), 60005)
})

test('decimals', () => {
  assert.equal(parseDuration('1.5h'), 5400000)
  assert.equal(parseDuration('0.25d'), 21600000)
  assert.throws(() => parseDuration('.5h'), SyntaxError)
  assert.throws(() => parseDuration('1.h'), SyntaxError)
})

test('spaces', () => {
  assert.equal(parseDuration('  1h   30m '), 5400000)
  assert.equal(parseDuration('2d 4h'), 187200000)
  assert.throws(() => parseDuration('1 h'), SyntaxError)
})

test('order and repetition', () => {
  assert.throws(() => parseDuration('30m1h'), SyntaxError)
  assert.throws(() => parseDuration('1h1h'), SyntaxError)
  assert.throws(() => parseDuration('1ms1s'), SyntaxError)
  assert.throws(() => parseDuration('1s1s'), SyntaxError)
  assert.equal(parseDuration('1s1ms'), 1001)
})

test('rounding', () => {
  assert.equal(parseDuration('0.0005s'), 1)
  assert.equal(parseDuration('0.0004s'), 0)
})

test('invalid input', () => {
  for (const bad of ['', '   ', '10', '5x', '-5s', '+5s', '1hr', 'h', '1h 2']) assert.throws(() => parseDuration(bad), SyntaxError, bad)
  assert.throws(() => parseDuration(5000), SyntaxError)
  assert.throws(() => parseDuration(null), SyntaxError)
})

test('formatDuration', () => {
  assert.equal(formatDuration(93784005), '1d2h3m4s5ms')
  assert.equal(formatDuration(0), '0ms')
  assert.equal(formatDuration(3600000), '1h')
  assert.equal(formatDuration(86400001), '1d1ms')
  assert.equal(formatDuration(187200000), '2d4h')
  assert.throws(() => formatDuration(-1), RangeError)
  assert.throws(() => formatDuration(1.5), RangeError)
  for (const x of [1, 999, 1000, 61000, 3599999, 90061001]) assert.equal(parseDuration(formatDuration(x)), x)
})
