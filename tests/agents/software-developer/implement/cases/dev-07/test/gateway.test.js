'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { handle } = require('../src/gateway')

test('requires a client id', () => {
  assert.equal(handle({}).status, 401)
  assert.equal(handle({ clientId: 'c1' }).status, 200)
})
