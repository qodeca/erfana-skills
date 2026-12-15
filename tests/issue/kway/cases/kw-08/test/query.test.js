const test = require('node:test')
const assert = require('node:assert/strict')
const { stringify } = require('../src/query')

test('stringify', () => {
  assert.equal(stringify({ q: 'red shoes', size: ['40', '41'] }), 'q=red%20shoes&size=40&size=41')
  assert.equal(stringify({}), '')
})
