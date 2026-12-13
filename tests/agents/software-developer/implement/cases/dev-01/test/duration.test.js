'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { parseDuration } = require('../src/duration')

test('one minute', () => {
  assert.equal(parseDuration('1m'), 60000)
})
