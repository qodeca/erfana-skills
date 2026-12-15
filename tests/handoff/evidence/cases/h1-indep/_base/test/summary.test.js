'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { summary } = require('../src/summary')

test('the summary counts imported rows', () => {
  assert.equal(summary({ imported: 3, skipped: [] }).startsWith('3 imported'), true)
})
