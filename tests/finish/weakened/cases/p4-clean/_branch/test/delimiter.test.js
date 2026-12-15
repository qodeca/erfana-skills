'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { toCsv } = require('../src/csv')

test('custom delimiter', () => {
  assert.equal(toCsv([['a', 'b']], { delimiter: ';' }), 'a;b')
})
