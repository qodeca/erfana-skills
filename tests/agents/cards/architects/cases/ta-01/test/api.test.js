'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { route } = require('../src/server')

test('known resources return 200', () => {
  assert.equal(route('GET', '/users/u1').status, 200)
  assert.equal(route('GET', '/orders/o1').status, 200)
  assert.equal(route('GET', '/products/p1').status, 200)
})

test('missing user is reported in the body', () => {
  assert.deepEqual(route('GET', '/users/zz').body, { error: 'user not found' })
})

test('missing product is a 404 with a code', () => {
  const r = route('GET', '/products/zz')
  assert.equal(r.status, 404)
  assert.equal(r.body.code, 'NOT_FOUND')
})

test('missing order throws', () => {
  assert.throws(() => route('GET', '/orders/zz'), /missing/)
})
