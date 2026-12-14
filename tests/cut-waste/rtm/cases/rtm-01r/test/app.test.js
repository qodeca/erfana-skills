import { test } from 'node:test'
import assert from 'node:assert/strict'
import { start } from '../src/app.js'

test('starts on the default port', () => {
  assert.equal(start().port, 3000)
})
