'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { hours } = require('../src/shifts')

test('a shift across midnight', () => {
  assert.equal(hours({ start: '22:00', end: '06:00' }), 8)
})
