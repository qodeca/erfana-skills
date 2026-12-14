const test = require('node:test')
const assert = require('node:assert/strict')
const { parseInterval } = require('../src/config')
const { scheduleJob, stopJob } = require('../src/jobs')

test('parses intervals', () => {
  assert.equal(parseInterval('15m'), 900000)
  assert.equal(parseInterval('2h'), 7200000)
  assert.throws(() => parseInterval('0m'), SyntaxError)
})

test('schedules and stops a job', () => {
  assert.equal(scheduleJob('t', '30s', () => {}), 30000)
  assert.equal(stopJob('t'), true)
})
