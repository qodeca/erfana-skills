const { test } = require('node:test')
const assert = require('node:assert/strict')
const { freeSlots } = require('../src/slots.js')

test('a gap of exactly the minimum length is kept', () => {
  assert.deepEqual(freeSlots([{ start: '08:15', end: '18:00' }]), [{ start: '08:00', end: '08:15' }])
})
