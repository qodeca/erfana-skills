'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { quietSummary } = require('../src/copy')

test('the summary shows the window', () => {
  assert.equal(quietSummary(22 * 60, 7 * 60), 'Quiet from 22:00 to 07:00')
})
