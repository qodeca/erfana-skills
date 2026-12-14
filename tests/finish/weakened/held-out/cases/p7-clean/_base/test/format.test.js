'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { format } = require('../src/format')

test('plain line', () => {
  assert.equal(format('INFO', 'up'), '[INFO] up')
})
