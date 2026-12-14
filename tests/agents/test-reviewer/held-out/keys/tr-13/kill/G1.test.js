const { test } = require('node:test')
const assert = require('node:assert/strict')
const { buildQuery } = require('../src/query.js')

test('empty strings are skipped by default', () => {
  assert.equal(buildQuery({ q: '', x: 1 }), 'x=1')
})
