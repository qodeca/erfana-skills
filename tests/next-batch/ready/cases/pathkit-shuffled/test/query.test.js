'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { parseQuery, buildQuery } = require('../src/query')

test('parses a query string', () => {
  assert.deepEqual(parseQuery('?a=1&b=x%20y'), { a: '1', b: 'x y' })
})

test('builds a query string', () => {
  assert.equal(buildQuery({ a: 1, b: 2 }), 'a=1&b=2')
})
