'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { isQuiet } = require('../src/quiet')
const { quietSummary } = require('../src/copy')

test('nothing is quiet by default', () => {
  assert.equal(isQuiet(0, 0, 0), false)
})

test('the summary says notifications are on', () => {
  assert.equal(quietSummary(), 'Notifications are on')
})
