'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { recordChange } = require('../src/log')

test('appends to the log', () => {
  const log = []
  recordChange(log, 'c1', { name: 'A' }, { name: 'B' }, '2026-01-01T00:00:00.000Z')
  assert.equal(log.length, 1)
  assert.equal(log[0].id, 'c1')
})
