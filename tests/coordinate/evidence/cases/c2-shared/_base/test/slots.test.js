'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { isOpen } = require('../src/slots')

test('open on a normal Monday', () => {
  assert.equal(isOpen('2026-12-14', [0]), true)
})

test('closed on Sunday', () => {
  assert.equal(isOpen('2026-12-13', [0]), false)
})
