const test = require('node:test')
const assert = require('node:assert/strict')
const store = require('../src/store')
const users = require('../src/users')

test('duplicate email at sign-up is a 409', () => {
  store.reset()
  users.signUp('kim@example.com', 'Kim')
  assert.equal(users.signUp('KIM@example.com', 'Kim 2').status, 409)
})

test('an email change waits for confirmation from the new address', () => {
  store.reset()
  const id = users.signUp('kim@example.com', 'Kim').body.id
  assert.equal(users.requestEmailChange(id, 'kim@new.example').status, 202)
  assert.equal(store.users.get(id).email, 'kim@example.com')
  const { token } = store.outbox.at(-1)
  users.confirmEmailChange(token)
  assert.equal(store.users.get(id).email, 'kim@new.example')
})
