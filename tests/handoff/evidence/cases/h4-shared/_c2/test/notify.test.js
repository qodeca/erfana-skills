'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { isQuiet } = require('../src/quiet')
const { quietSummary } = require('../src/copy')

test('23:00 is inside 22:00 to 07:00', () => {
  assert.equal(isQuiet(23 * 60, 22 * 60, 7 * 60), true)
})

test('12:00 is outside 22:00 to 07:00', () => {
  assert.equal(isQuiet(12 * 60, 22 * 60, 7 * 60), false)
})

test('the summary shows the window', () => {
  assert.equal(quietSummary(22 * 60, 7 * 60), 'Quiet from 22:00 to 07:00')
})
