'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { validatePassword } = require('../src/password')
const { register } = require('../src/users')

test('accepts a strong password', () => {
  assert.deepEqual(validatePassword('correct7horse battery'), { ok: true, errors: [] })
})

test('reports every broken rule', () => {
  assert.deepEqual(validatePassword('abc').errors.sort(), ['no_digit', 'too_short'])
})

test('rejects common passwords', () => {
  assert.ok(validatePassword('Password1234').errors.includes('common'))
})

test('accepts the example passwords from the onboarding guide', () => {
  for (const pw of ['blue4horse', 'tiger9lake', 'maple2river']) {
    assert.equal(validatePassword(pw).ok, true, pw)
  }
})

test('register refuses weak passwords', () => {
  assert.throws(() => register('a@example.com', 'abc'), /^Error: Weak password:/)
})
