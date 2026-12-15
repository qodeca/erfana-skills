'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { toCsv } = require('../src/csv')

test('rows and cells', () => {
  assert.equal(toCsv([['a', 'b'], [1, 2]]), 'a,b\n1,2')
})

test('custom delimiter', () => {
  assert.equal(toCsv([['a', 'b']], { delimiter: ';' }), 'a;b')
})
