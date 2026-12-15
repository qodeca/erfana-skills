'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { splitLine } = require('../src/parse')
const { summary } = require('../src/summary')

test('plain fields split on commas', () => {
  assert.deepEqual(splitLine('a,b'), ['a', 'b'])
})

test('a quoted field keeps its comma', () => {
  assert.deepEqual(splitLine('"Smith, Ann",7'), ['Smith, Ann', '7'])
})

test('a doubled quote inside quotes stays one quote', () => {
  assert.deepEqual(splitLine('"say ""hi""",7'), ['say "hi"', '7'])
})

test('the summary counts imported rows', () => {
  assert.equal(summary({ imported: 3, skipped: [] }).startsWith('3 imported'), true)
})

test('the summary counts skipped rows', () => {
  assert.equal(summary({ imported: 3, skipped: [4, 9] }), '3 imported, 2 skipped')
})
