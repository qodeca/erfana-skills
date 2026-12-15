'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { isQuiet } = require('../src/quiet')

test('nothing is quiet by default', () => {
  assert.equal(isQuiet(0, 0, 0), false)
})
