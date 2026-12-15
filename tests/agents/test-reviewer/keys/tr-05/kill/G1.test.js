import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCsvLine } from '../src/csv.js'

test('trim leaves the spaces inside a quoted field', () => {
  assert.deepEqual(parseCsvLine('a," b "', { trim: true }), ['a', ' b '])
})
