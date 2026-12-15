'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { unsubscribeUrl } = require('../src/unsubscribe')

test('the link holds the token', () => {
  assert.equal(unsubscribeUrl('https://example.com', 'abc'), 'https://example.com/unsubscribe/abc')
})
