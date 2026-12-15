'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { trackedLink } = require('../src/links')

test('a plain link gets a query', () => {
  assert.equal(trackedLink('https://example.com/a', 7), 'https://example.com/a?nl=7')
})

test('an existing query is kept', () => {
  assert.equal(trackedLink('https://example.com/a?x=1', 7), 'https://example.com/a?x=1&nl=7')
})
