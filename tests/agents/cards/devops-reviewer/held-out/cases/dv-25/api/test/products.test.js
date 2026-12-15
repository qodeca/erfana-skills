'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { handler } = require('../src/server')

test('lists products', () => {
  let body = ''
  handler({ url: '/api/products' }, { writeHead() {}, end(b) { body = b } })
  assert.strictEqual(JSON.parse(body).length, 2)
})
