import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseDuration } from '../src/duration.js'

test('rejects a repeated unit', () => {
  assert.throws(() => parseDuration('1h2h'), /out of order/)
})
