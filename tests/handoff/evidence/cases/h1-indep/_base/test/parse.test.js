'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { splitLine } = require('../src/parse')

test('plain fields split on commas', () => {
  assert.deepEqual(splitLine('a,b'), ['a', 'b'])
})
