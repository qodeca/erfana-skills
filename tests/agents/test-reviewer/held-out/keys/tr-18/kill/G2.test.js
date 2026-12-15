import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatDuration } from '../src/duration.js'

test('the default stops after two units even when more are non-zero', () => {
  assert.equal(formatDuration(93784), '1d 2h')
})
