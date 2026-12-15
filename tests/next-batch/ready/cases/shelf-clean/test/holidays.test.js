'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { isClosed } = require('../src/holidays')

test('closed on Christmas Day', () => {
  assert.equal(isClosed('2026-12-25'), true)
})

test('open on an ordinary day', () => {
  assert.equal(isClosed('2026-12-23'), false)
})
