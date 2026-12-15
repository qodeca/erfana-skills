'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { addBusinessDays } = require('../src/dates')

test('within one week', () => {
  assert.equal(addBusinessDays('2026-12-14', 2), '2026-12-16')
})

test.skip('a Friday plus one is the Monday', () => {
  assert.equal(addBusinessDays('2026-12-11', 1), '2026-12-14')
})

test('zero days is the same day', () => {
  assert.equal(addBusinessDays('2026-12-14', 0), '2026-12-14')
})

test('holidays do not count', () => {
  assert.equal(addBusinessDays('2026-12-23', 1, ['2026-12-24']), '2026-12-25')
})
