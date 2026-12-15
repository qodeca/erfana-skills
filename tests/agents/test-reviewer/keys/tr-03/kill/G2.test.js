import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPassword } from '../src/password.js'

test('a password of exactly 128 characters is long enough but not too long', () => {
  assert.deepEqual(checkPassword('Ab1-' + 'xy'.repeat(62)).problems, [])
})
