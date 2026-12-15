'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { parseDuration } = require('../src/duration')
const { schedule, listJobs } = require('../src/scheduler')

test('combined units', () => {
  assert.equal(parseDuration('1h30m'), 5400000)
  assert.equal(parseDuration('2d 4h'), 2 * 86400000 + 4 * 3600000)
  assert.equal(parseDuration('1m 30s 250ms'), 90250)
})

test('milliseconds and decimals', () => {
  assert.equal(parseDuration('500ms'), 500)
  assert.equal(parseDuration('1.5h'), 5400000)
  assert.equal(parseDuration('0.0016s'), 2)
  assert.equal(parseDuration('0s'), 0)
})

test('ignores surrounding whitespace', () => {
  assert.equal(parseDuration('  10s '), 10000)
})

test('rejects units out of order or repeated', () => {
  assert.throws(() => parseDuration('30m1h'), TypeError)
  assert.throws(() => parseDuration('1m1m'), TypeError)
  assert.throws(() => parseDuration('1s1ms1s'), TypeError)
})

test('rejects malformed text with the exact message', () => {
  for (const bad of ['', '   ', '5x', '-1s', '+1s', 'h', '1H', '1h30']) {
    assert.throws(() => parseDuration(bad), err => err instanceof TypeError && err.message === 'Invalid duration: "' + bad + '"', JSON.stringify(bad))
  }
})

test('schedule accepts duration strings and numbers', () => {
  schedule({ name: 'report', every: '1h30m', run() {} })
  schedule({ name: 'ping', every: 15000, run() {} })
  const jobs = listJobs()
  assert.equal(jobs.find(j => j.name === 'report').every, 5400000)
  assert.equal(jobs.find(j => j.name === 'ping').every, 15000)
})

test('schedule rejects a bad duration string', () => {
  assert.throws(() => schedule({ name: 'bad', every: 'soon', run() {} }), TypeError)
})
