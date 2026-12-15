'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { preheader } = require('../src/preheader')

test('a set preheader is used', () => {
  assert.equal(preheader({ preheader: 'Hi' }), 'Hi')
})
