'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { format } = require('../src/format')

test('plain line', () => {
  assert.equal(format('INFO', 'up'), '[INFO] up')
})

test('errors in red', () => {
  assert.ok(format('ERROR', 'x', { color: true }).startsWith('\u001b[31m'))
})
