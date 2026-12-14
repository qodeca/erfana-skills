'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { slugify } = require('../src/slug')

test('digits are kept', () => {
  assert.equal(slugify('Top 10 tips'), 'top-10-tips')
})
