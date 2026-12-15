'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { parseQuery, stringifyQuery } = require('../src/query')

test('simple pairs', () => {
  assert.deepEqual(parseQuery('?a=1&b=two'), { a: '1', b: 'two' })
  assert.equal(stringifyQuery({ a: '1', b: 'two' }), 'a=1&b=two')
})

test('repeated keys become arrays', () => {
  assert.deepEqual(parseQuery('color=red&color=blue'), { color: ['red', 'blue'] })
})
