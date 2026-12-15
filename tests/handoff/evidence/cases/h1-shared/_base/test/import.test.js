'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { splitLine } = require('../src/parse')
const { summary } = require('../src/summary')

test('plain fields split on commas', () => {
  assert.deepEqual(splitLine('a,b'), ['a', 'b'])
})

test('the summary counts imported rows', () => {
  assert.equal(summary({ imported: 3, skipped: [] }).startsWith('3 imported'), true)
})
