import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPassword } from '../src/password.js'

test('the username check ignores letter case', () => {
  assert.deepEqual(checkPassword('Correct-Alice-77', { username: 'alice' }).problems, ['contains-username'])
})
