'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { saveSeller, getSeller } = require('../src/sellers')

test('requires an id', () => {
  assert.throws(() => saveSeller({ name: 'x' }), /id is required/)
})
