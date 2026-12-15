'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { slugify } = require('../src/slug')

test('words are joined by one dash', () => {
  assert.equal(slugify('Blue Mug, large'), 'blue-mug-large')
})
