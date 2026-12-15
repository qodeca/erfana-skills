'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { categoryOf } = require('../src/categories')

test('a memo rule picks the category', () => {
  assert.equal(categoryOf({ memo: 'TRAIN 12' }, [{ match: 'TRAIN', category: 'travel' }]), 'travel')
})
