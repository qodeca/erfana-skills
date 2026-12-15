'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { formatDuration } = require('../src/format')

test('formats compound durations', () => {
  assert.strictEqual(formatDuration(5_400_000), '1h30m')
  assert.strictEqual(formatDuration(1500), '1s500ms')
})
