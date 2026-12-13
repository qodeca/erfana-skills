const { test } = require('node:test')
const assert = require('node:assert/strict')
const { overlaps } = require('../src/slots.js')

test('back-to-back slots do not overlap', () => {
  assert.equal(overlaps({ start: '10:00', end: '11:00' }, { start: '11:00', end: '12:00' }), false)
})
