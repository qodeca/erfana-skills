'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { quietSummary } = require('../src/copy')

test('the summary says notifications are on', () => {
  assert.equal(quietSummary(), 'Notifications are on')
})
