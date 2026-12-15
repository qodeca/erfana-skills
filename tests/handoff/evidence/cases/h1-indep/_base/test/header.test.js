'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { readHeader } = require('../src/header')

test('a header splits into names', () => {
  assert.deepEqual(readHeader('id,name'), ['id', 'name'])
})
