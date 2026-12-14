const test = require('node:test')
const assert = require('node:assert/strict')
const { checkSignup } = require('../src/signup')

test('reports every invalid field', () => {
  assert.deepEqual(checkSignup({ username: 'x', email: 'nope' }), { ok: false, errors: ['username', 'email'] })
})

test('accepts a valid sign-up', () => {
  assert.deepEqual(checkSignup({ username: 'ada_l', email: 'ada@example.com' }), { ok: true, errors: [] })
})
