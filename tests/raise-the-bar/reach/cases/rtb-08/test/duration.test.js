'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { parseDuration } = require('../src/duration')

test('parses single units', () => {
  assert.strictEqual(parseDuration('45s'), 45_000)
  assert.strictEqual(parseDuration('2h'), 7_200_000)
})

test('rejects garbage', () => {
  assert.throws(() => parseDuration('soon'), SyntaxError)
})
