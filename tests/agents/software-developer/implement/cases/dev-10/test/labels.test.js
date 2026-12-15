'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { chapterLabel } = require('../src/labels')

test('arabic labels', () => {
  assert.equal(chapterLabel(3), 'Chapter 3')
})
