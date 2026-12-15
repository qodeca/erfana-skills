const test = require('node:test')
const assert = require('node:assert/strict')
const { createAccount } = require('../src/accounts')
const { updateProfile } = require('../src/profile')
const { ValidationError } = require('../src/errors')

test('creates an account with a normalised email', () => {
  const a = createAccount({ email: ' Kim@Example.com ', password: 'long-enough-pw' })
  assert.equal(a.email, 'kim@example.com')
})

test('rejects a short password and a duplicate email', () => {
  assert.throws(() => createAccount({ email: 'x@example.com', password: 'short' }), ValidationError)
  createAccount({ email: 'dup@example.com', password: 'long-enough-pw' })
  assert.throws(() => createAccount({ email: 'dup@example.com', password: 'long-enough-pw' }), ValidationError)
})

test('updates the bio', () => {
  const a = createAccount({ email: 'bio@example.com', password: 'long-enough-pw' })
  assert.equal(updateProfile(a.id, { bio: ' Hello ' }).bio, 'Hello')
  assert.throws(() => updateProfile(a.id, { bio: 'x'.repeat(161) }), ValidationError)
})
