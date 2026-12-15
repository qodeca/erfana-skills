'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { toRow } = require('../src/export')

test('a row holds the date and the total', () => {
  assert.equal(toRow({ date: '2026-12-01', total: 12.5 }), '2026-12-01;12.50')
})
