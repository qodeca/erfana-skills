'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { roundEntry } = require('../src/round')

test('an hour is one', () => {
  assert.equal(roundEntry(60), 1)
})
