const { test } = require('node:test')
const assert = require('node:assert/strict')
const { parseTime } = require('../src/slots.js')

test('rejects hour 24', () => {
  assert.throws(() => parseTime('24:00'), /invalid time/)
})
