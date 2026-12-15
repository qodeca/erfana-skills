'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { formatDuration } = require('../src/format')
const { stepLine } = require('../src/report')

test('formats hours, minutes and seconds and drops zero parts', () => {
  assert.equal(formatDuration(3725), '1h 2m 5s')
  assert.equal(formatDuration(3605), '1h 5s')
  assert.equal(formatDuration(90), '1m 30s')
})

test('steps under two minutes show seconds, matching the dashboard', () => {
  assert.equal(formatDuration(45), '45s')
  assert.equal(formatDuration(90), '90s')
  assert.equal(formatDuration(119), '119s')
})

test('zero is 0s', () => {
  assert.equal(formatDuration(0), '0s')
})

test('rejects negative and fractional input', () => {
  assert.throws(() => formatDuration(-1), RangeError)
  assert.throws(() => formatDuration(1.5), RangeError)
})

test('step lines use the readable format', () => {
  assert.equal(stepLine('test', 3605), 'step test took 1h 5s')
})
