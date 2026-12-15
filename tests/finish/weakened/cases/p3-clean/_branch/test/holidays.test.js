'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { addBusinessDays } = require('../src/dates')

test('holidays do not count', () => {
  assert.equal(addBusinessDays('2026-12-24', 1, ['2026-12-25']), '2026-12-28')
})
