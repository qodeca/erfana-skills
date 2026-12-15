const { test } = require('node:test')
const assert = require('node:assert/strict')
const { parseQuery } = require('../src/query.js')

test('a plus sign in a value decodes to a space', () => {
  assert.deepEqual(parseQuery('q=red+shoes'), { q: 'red shoes' })
})
