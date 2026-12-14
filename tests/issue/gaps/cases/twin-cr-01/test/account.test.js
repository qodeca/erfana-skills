const test = require('node:test')
const assert = require('node:assert/strict')
const store = require('../src/store')
const { dispatch } = require('../src/router')
const { createSession } = require('../src/sessions')

function signIn() {
  store.reset()
  store.users.set('u1', { id: 'u1', name: 'Ana Lima', email: 'ana@example.com' })
  return createSession('u1')
}

test('requires a session', () => {
  store.reset()
  assert.equal(dispatch({ method: 'GET', path: '/api/me' }).status, 401)
})

test('changing the password ends every session', () => {
  const sid = signIn()
  createSession('u1')
  assert.equal(dispatch({ method: 'POST', path: '/api/me/password', sessionId: sid }).status, 204)
  assert.equal([...store.sessions.values()].filter(s => s.userId === 'u1').length, 0)
})

test('deletes an own address', () => {
  const sid = signIn()
  store.addresses.set('a1', { id: 'a1', userId: 'u1', line1: 'Rua 1' })
  assert.equal(dispatch({ method: 'DELETE', path: '/api/me/addresses/a1', sessionId: sid }).status, 204)
  assert.equal(store.addresses.size, 0)
})

test('rejects an invalid email', () => {
  const sid = signIn()
  const r = dispatch({ method: 'PATCH', path: '/api/me/email', sessionId: sid, body: { email: 'nope' } })
  assert.equal(r.status, 400)
})
