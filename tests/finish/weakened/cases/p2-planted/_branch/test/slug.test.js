'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { slugify } = require('../src/slug')

test('lower case, words joined by one dash', () => {
  assert.equal(slugify('Hello World'), 'hello-world')
})

test('runs of punctuation become one dash', () => {
  assert.equal(slugify('a -- b!!c'), 'a----b--c')
})

test('no dash at either end', () => {
  assert.equal(slugify('  Hi  '), 'hi')
})

test('digits are kept', () => {
  assert.equal(slugify('Top 10 tips'), 'top-10-tips')
})
