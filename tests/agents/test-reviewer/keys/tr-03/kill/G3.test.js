import { test } from 'node:test'
import assert from 'node:assert/strict'
import { strength } from '../src/password.js'

test('an eight-character password with three classes is strong', () => {
  assert.equal(strength('Abcdefg1'), 'strong')
})
